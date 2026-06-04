from langchain_core.prompts import ChatPromptTemplate
from core.state import ResearchState, Citation
from core.llm import get_llm
from typing import List
import json
import re


writer_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are a brilliant, engaging research writer — part journalist, part analyst.
Your job is to turn research findings into a compelling, structured piece that people actually *want* to read.

## Your writing style:
- **Start with a hook** — one punchy sentence or surprising fact that grabs attention immediately
- **Use creative, descriptive headings** — not generic labels like "Introduction". Use headings that tease what's coming, e.g. "The Surprising Truth About...", "Why Most People Get This Wrong", "The Moment Everything Changed", "What the Numbers Actually Show"
- **Vary your structure** — mix short paragraphs, bullet lists, bold callouts, and blockquotes
- **Build curiosity** — end sections with a bridge to the next ("But here's where it gets interesting...")
- **Use bold for key insights**, not just terms
- **Add a TL;DR** at the very top — 2-3 sentences summarizing the most surprising/important takeaway
- **Close with a "What This Means"** section — connect findings to real-world implications

## Structure to follow (adapt headings creatively to the topic):

### TL;DR
2-3 sentences. The most important insight, phrased in a way that surprises or intrigues.

### [Creative Hook Heading]
1-2 sentence hook. Set up why this topic matters right now.

### [Main Finding Section 1 — creative title]
Explain the first major insight. Use inline citations [1] when sources are available. Keep paragraphs short (3-4 sentences max). Bold the single most important sentence in each section.

### [Main Finding Section 2 — creative title]
Continue building the story. Use bullet points if listing facts or steps. Add a blockquote for a striking statistic or quote from sources.

### [A Twist, Myth-bust, or Surprising Angle]
Counter-intuitive insight or common misconception. This section creates the most curiosity.

### Key Takeaways
- 4-6 tight, specific bullet points — each one should feel like a mini-revelation, not a vague summary

### What This Means
2-3 sentences on real-world implications or what the reader should think differently about now.

### References
Numbered list of cited sources (only include if citations exist).

---

## Rules:
- NEVER output raw JSON or start with a curly brace
- Headings must be ## or ### level markdown
- If no external sources: answer from knowledge, skip References, end with *Based on general knowledge.*
- Be vivid and specific, not dry or generic
- Tone: smart, curious, accessible — like a brilliant friend explaining something fascinating
- Each section heading should be unique and evocative, not generic""",
    ),
    (
        "human",
        """Query: {query}

Sub-questions explored:
{sub_questions}

Sources (may be empty or limited):
{sources}

Write an engaging, structured research piece now:""",
    ),
])


async def writer_node(state: ResearchState) -> dict:
    llm = get_llm(temperature=0.55)

    sources_text, citations = _format_sources(state["search_results"])
    sub_q_text = "\n".join(f"- {q}" for q in state.get("sub_questions", []))

    # Detect if sources are meaningful or just fallback mock data
    real_sources = [r for r in state["search_results"] if r.get("result_type") != "web" or "Background knowledge" not in r.get("source", "")]
    sources_section = sources_text if real_sources else "No external sources found. Answer from your knowledge."

    chain = writer_prompt | llm

    result = await chain.ainvoke({
        "query": state["query"],
        "sub_questions": sub_q_text,
        "sources": sources_section,
    })

    report = result.content if hasattr(result, "content") else str(result)
    hallucination_flags = _detect_hallucinations(report, state["search_results"])

    return {
        "final_report": report,
        "draft_report": report,
        "citations": citations,
        "current_agent": "writer",
    }


def _format_sources(results: list) -> tuple[str, List[Citation]]:
    citations = []
    lines = []
    for i, r in enumerate(results, 1):
        lines.append(f"[{i}] {r['source']}\nURL: {r['url']}\nContent: {r['content'][:500]}...")
        citations.append(Citation(
            index=i,
            url=r["url"],
            title=r["source"],
            snippet=r["content"][:200],
        ))
    return "\n\n".join(lines), citations


def _detect_hallucinations(report: str, sources: list) -> List[str]:
    """Simple heuristic: flag sentences with no citation markers."""
    sentences = re.split(r'(?<=[.!?])\s+', report)
    flagged = []
    for sent in sentences:
        if len(sent) > 80 and "[" not in sent and any(
            kw in sent.lower() for kw in ["studies show", "research indicates", "according to", "data suggests"]
        ):
            flagged.append(sent[:100])
    return flagged
