from typing import TypedDict, Annotated, List, Optional, Literal
from langgraph.graph import add_messages


class SearchResult(TypedDict):
    source: str
    content: str
    url: str
    relevance_score: float
    result_type: str  # "web" or "rag"


class Citation(TypedDict):
    index: int
    url: str
    title: str
    snippet: str


class ResearchState(TypedDict):
    query: str
    session_id: str
    sub_questions: List[str]
    search_results: List[SearchResult]
    retrieved_chunks: List[dict]
    draft_report: str
    final_report: str
    citations: List[Citation]
    messages: Annotated[list, add_messages]
    iteration: int
    current_agent: str
    error: Optional[str]
    next: Optional[str]
