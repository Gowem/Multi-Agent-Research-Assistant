export type AgentName = 'planner' | 'researcher' | 'writer' | 'orchestrator'

export type AgentStatus = 'idle' | 'active' | 'done' | 'error'

export interface Citation {
  index: number
  url: string
  title: string
  snippet: string
}

export interface SearchResult {
  source: string
  content: string
  url: string
  relevance_score: number
  result_type: 'web' | 'rag'
}

export interface ResearchSession {
  sessionId: string
  query: string
  subQuestions: string[]
  sources: SearchResult[]
  report: string
  citations: Citation[]
  latency?: number
  status: 'idle' | 'planning' | 'researching' | 'writing' | 'done' | 'error'
  errorMessage?: string
}

export interface StreamEvent {
  type:
    | 'session'
    | 'agent_start'
    | 'agent_done'
    | 'token'
    | 'done'
    | 'error'
    | 'cached'
  agent?: AgentName
  session_id?: string
  sub_questions?: string[]
  source_count?: number
  sources?: SearchResult[]
  report?: string
  citations?: Citation[]
  content?: string
  message?: string
  data?: {
    report: string
    citations: Citation[]
    sub_questions: string[]
    sources: SearchResult[]
    latency_s: number
  }
}
