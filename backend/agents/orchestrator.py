from langgraph.graph import StateGraph, END
from core.state import ResearchState
from .planner import planner_node
from .researcher import researcher_node
from .writer import writer_node


def route(state: ResearchState) -> str:
    if state.get("error"):
        return END
    if not state.get("sub_questions"):
        return "planner"
    if not state.get("search_results"):
        return "researcher"
    if not state.get("final_report"):
        return "writer"
    return END


def build_graph():
    workflow = StateGraph(ResearchState)

    workflow.add_node("planner", planner_node)
    workflow.add_node("researcher", researcher_node)
    workflow.add_node("writer", writer_node)

    workflow.set_conditional_entry_point(route, {
        "planner": "planner",
        "researcher": "researcher",
        "writer": "writer",
        END: END,
    })

    workflow.add_conditional_edges("planner", route, {
        "researcher": "researcher",
        END: END,
    })
    workflow.add_conditional_edges("researcher", route, {
        "writer": "writer",
        END: END,
    })
    workflow.add_edge("writer", END)

    return workflow.compile()


graph = build_graph()
