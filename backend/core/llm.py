from .config import settings


def get_llm(temperature: float = 0.1):
    """
    Auto-selects the best available LLM.
    Priority: Groq (free) -> Anthropic -> OpenAI.
    """
    provider = settings.llm_provider

    # Auto-detect
    if provider == "auto":
        if settings.groq_api_key:
            provider = "groq"
        elif settings.anthropic_api_key:
            provider = "anthropic"
        elif settings.openai_api_key:
            provider = "openai"
        else:
            raise RuntimeError(
                "No LLM API key is configured. Add GROQ_API_KEY, ANTHROPIC_API_KEY, "
                "or OPENAI_API_KEY to backend/.env, then restart the backend."
            )

    if provider == "groq":
        if not settings.groq_api_key:
            raise RuntimeError("LLM_PROVIDER is 'groq', but GROQ_API_KEY is not configured.")
        from langchain_groq import ChatGroq
        return ChatGroq(
            model=settings.groq_model,
            groq_api_key=settings.groq_api_key,
            temperature=temperature,
        )

    if provider == "anthropic":
        if not settings.anthropic_api_key:
            raise RuntimeError("LLM_PROVIDER is 'anthropic', but ANTHROPIC_API_KEY is not configured.")
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model=settings.anthropic_model,
            anthropic_api_key=settings.anthropic_api_key,
            temperature=temperature,
        )

    if provider != "openai":
        raise RuntimeError(f"Unsupported LLM_PROVIDER '{provider}'. Use auto, groq, anthropic, or openai.")
    if not settings.openai_api_key:
        raise RuntimeError("LLM_PROVIDER is 'openai', but OPENAI_API_KEY is not configured.")

    from langchain_openai import ChatOpenAI
    return ChatOpenAI(
        model=settings.openai_model,
        openai_api_key=settings.openai_api_key,
        temperature=temperature,
    )
