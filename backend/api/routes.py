from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import json
import uuid
import time
import traceback

from agents.orchestrator import graph
from core.state import ResearchState
from services.cache import get_cached_response, cache_response
from services.vector_store import ingest_document

router = APIRouter()


class ResearchRequest(BaseModel):
    query: str
    session_id: Optional[str] = None


@router.post("/research/stream")
async def stream_research(request: ResearchRequest):
    session_id = request.session_id or str(uuid.uuid4())

    async def generate():
        start_time = time.time()
        yield f"data: {json.dumps({'type': 'session', 'session_id': session_id})}\n\n"

        cache_key = f"{session_id}:{request.query}"
        cached = await get_cached_response(cache_key)
        if cached:
            yield f"data: {json.dumps({'type': 'cached', 'data': cached})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
            return

        initial_state: ResearchState = {
            "query": request.query,
            "session_id": session_id,
            "sub_questions": [],
            "search_results": [],
            "retrieved_chunks": [],
            "draft_report": "",
            "final_report": "",
            "citations": [],
            "messages": [],
            "iteration": 0,
            "current_agent": "orchestrator",
            "error": None,
            "next": None,
        }

        # Track final data across events
        final_report = ""
        final_citations = []
        final_sub_questions = []
        final_sources = []
        # Track which nodes are currently active to filter token streams
        active_node_set: set = set()
        writer_active = False  # Extra guard: only stream tokens once writer actually starts

        try:
            async for event in graph.astream_events(initial_state, version="v2"):
                etype = event.get("event", "")
                ename = event.get("name", "")
                # Which LangGraph node this event belongs to
                node = event.get("metadata", {}).get("langgraph_node", "")

                if etype == "on_chain_start" and ename in ("planner", "researcher", "writer"):
                    active_node_set.add(ename)
                    if ename == "writer":
                        writer_active = True
                    yield f"data: {json.dumps({'type': 'agent_start', 'agent': ename})}\n\n"

                elif etype == "on_chain_end" and ename in ("planner", "researcher", "writer"):
                    active_node_set.discard(ename)
                    if ename == "writer":
                        writer_active = False
                    output = event.get("data", {}).get("output", {})
                    payload: dict = {"type": "agent_done", "agent": ename}

                    if ename == "planner":
                        sq = output.get("sub_questions", [])
                        final_sub_questions = sq
                        payload["sub_questions"] = sq
                    elif ename == "researcher":
                        results = output.get("search_results", [])
                        final_sources = results[:10]
                        payload["source_count"] = len(results)
                        payload["sources"] = final_sources
                    elif ename == "writer":
                        rpt = output.get("final_report", "")
                        cits = output.get("citations", [])
                        if rpt:
                            final_report = rpt
                        if cits:
                            final_citations = cits
                        payload["report"] = final_report
                        payload["citations"] = final_citations

                    yield f"data: {json.dumps(payload)}\n\n"

                # Only stream tokens from the WRITER node — double-guarded
                elif etype == "on_chat_model_stream" and (node == "writer" and writer_active):
                    chunk = event.get("data", {}).get("chunk")
                    if chunk and hasattr(chunk, "content") and chunk.content:
                        yield f"data: {json.dumps({'type': 'token', 'content': chunk.content})}\n\n"

            # Send final done event with all accumulated data
            response_data = {
                "report": final_report,
                "citations": final_citations,
                "sub_questions": final_sub_questions,
                "sources": final_sources,
                "latency_s": round(time.time() - start_time, 2),
            }
            if final_report:  # Only cache if we actually got a report
                await cache_response(cache_key, response_data)
            yield f"data: {json.dumps({'type': 'done', 'data': response_data})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
    })


@router.post("/research")
async def run_research(request: ResearchRequest):
    session_id = request.session_id or str(uuid.uuid4())
    initial_state: ResearchState = {
        "query": request.query, "session_id": session_id,
        "sub_questions": [], "search_results": [], "retrieved_chunks": [],
        "draft_report": "", "final_report": "", "citations": [],
        "messages": [], "iteration": 0, "current_agent": "orchestrator",
        "error": None, "next": None,
    }
    try:
        final = await graph.ainvoke(initial_state)
        return {
            "session_id": session_id, "query": request.query,
            "report": final.get("final_report", ""),
            "citations": final.get("citations", []),
            "sub_questions": final.get("sub_questions", []),
            "sources": final.get("search_results", [])[:10],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/upload/{session_id}")
async def upload_document(session_id: str, file: UploadFile = File(...)):
    allowed = {".pdf", ".txt", ".md"}
    ext = ("." + file.filename.split(".")[-1].lower()) if "." in file.filename else ""
    if ext not in allowed:
        raise HTTPException(400, detail=f"Unsupported file type. Use: {', '.join(allowed)}")
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(400, detail="File too large (max 10 MB)")
    try:
        chunks = await ingest_document(contents, file.filename, session_id)
        return {"message": f"Uploaded {file.filename} ({chunks} chunks indexed)", "session_id": session_id}
    except Exception as e:
        # Log full traceback to console for debugging
        print(f"\n[UPLOAD ERROR] {file.filename}")
        traceback.print_exc()
        raise HTTPException(500, detail=f"Upload failed: {str(e)}")


@router.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
