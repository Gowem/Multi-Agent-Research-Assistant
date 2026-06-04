from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel
from typing import List
from core.state import ResearchState
from core.llm import get_llm


class PlannerOutput(BaseModel):
    sub_questions: List[str]


planner_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are an expert research planner. Your job is to decompose a complex research query into 3-5 specific, focused sub-questions that together fully answer the original query.

Rules:
- Each sub-question must be self-contained and answerable independently
- Cover different aspects of the main query (breadth + depth)
- Be specific enough for targeted web searches
- Output ONLY valid JSON: {{"sub_questions": ["q1", "q2", ...]}}""",
    ),
    ("human", "Research query: {query}"),
])


async def planner_node(state: ResearchState) -> dict:
    llm = get_llm(temperature=0.2)
    chain = planner_prompt | llm | JsonOutputParser()

    try:
        result = await chain.ainvoke({"query": state["query"]})
        sub_questions = result.get("sub_questions", [])
        if not sub_questions:
            sub_questions = [state["query"]]
    except Exception:
        sub_questions = [state["query"]]

    return {
        "sub_questions": sub_questions,
        "current_agent": "planner",
        "iteration": state.get("iteration", 0) + 1,
    }
