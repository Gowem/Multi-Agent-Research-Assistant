from typing import List
from core.state import ResearchState, SearchResult
from core.config import settings
import hashlib


async def researcher_node(state: ResearchState) -> dict:
    all_results: List[SearchResult] = []

    for question in state["sub_questions"]:
        try:
            web_results = await _web_search(question)
            all_results.extend(web_results)
        except Exception:
            pass

        try:
            rag_results = await _rag_search(question, state.get("session_id", "default"))
            all_results.extend(rag_results)
        except Exception:
            pass

    # Always have at least one result so writer can proceed
    if not all_results:
        all_results = _mock_results(state["query"])

    ranked = _deduplicate_and_rank(all_results)
    return {"search_results": ranked[:15], "current_agent": "researcher"}


async def _web_search(query: str) -> List[SearchResult]:
    if settings.tavily_api_key:
        results = await _tavily_search(query)
        if results:
            return results
    return await _ddgs_search(query)


async def _tavily_search(query: str) -> List[SearchResult]:
    try:
        from tavily import TavilyClient
        client = TavilyClient(api_key=settings.tavily_api_key)
        response = client.search(query=query, max_results=5)
        return [
            SearchResult(source=r.get("title", "Web"), content=r.get("content", ""),
                         url=r.get("url", ""), relevance_score=r.get("score", 0.5), result_type="web")
            for r in response.get("results", []) if r.get("content")
        ]
    except Exception:
        return []


async def _ddgs_search(query: str) -> List[SearchResult]:
    try:
        try:
            from ddgs import DDGS
        except ImportError:
            from duckduckgo_search import DDGS

        results = []
        with DDGS() as ddgs:
            for r in ddgs.text(query, max_results=5):
                body = r.get("body", "") or r.get("snippet", "")
                if body:
                    results.append(SearchResult(
                        source=r.get("title", "Web"), content=body,
                        url=r.get("href", ""), relevance_score=0.6, result_type="web",
                    ))
        return results
    except Exception:
        return []


async def _rag_search(query: str, session_id: str) -> List[SearchResult]:
    try:
        from services.vector_store import get_local_vectorstore
        vs = get_local_vectorstore(session_id)
        docs = vs.similarity_search_with_score(query, k=3)
        return [
            SearchResult(source=doc.metadata.get("filename", "Document"), content=doc.page_content,
                         url=doc.metadata.get("source", ""), relevance_score=float(1 - score), result_type="rag")
            for doc, score in docs
        ]
    except Exception:
        return []


def _mock_results(query: str) -> List[SearchResult]:
    return [SearchResult(
        source="Background knowledge",
        content=f"The AI will use its training knowledge to answer: {query}",
        url="", relevance_score=0.3, result_type="web",
    )]


def _deduplicate_and_rank(results: List[SearchResult]) -> List[SearchResult]:
    seen = set()
    unique = []
    for r in results:
        h = hashlib.md5(r["content"][:200].encode()).hexdigest()
        if h not in seen and len(r["content"]) > 30:
            seen.add(h)
            unique.append(r)
    return sorted(unique, key=lambda x: x["relevance_score"], reverse=True)
