import { useState, useCallback, useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { streamResearch } from '../lib/api'
import type { ResearchSession, AgentName, AgentStatus, SearchResult, Citation } from '../types'

export function useResearch() {
  const [session, setSession] = useState<ResearchSession | null>(null)
  const [agentStatuses, setAgentStatuses] = useState<Record<AgentName, AgentStatus>>({
    orchestrator: 'idle',
    planner: 'idle',
    researcher: 'idle',
    writer: 'idle',
  })
  const [streamingReport, setStreamingReport] = useState('')
  const sessionIdRef = useRef<string>(uuidv4())

  const updateAgent = (agent: AgentName, status: AgentStatus) => {
    setAgentStatuses(prev => ({ ...prev, [agent]: status }))
  }

  const run = useCallback(async (query: string) => {
    const sessionId = sessionIdRef.current

    setStreamingReport('')
    setAgentStatuses({ orchestrator: 'active', planner: 'idle', researcher: 'idle', writer: 'idle' })
    setSession({
      sessionId,
      query,
      subQuestions: [],
      sources: [],
      report: '',
      citations: [],
      status: 'planning',
    })

    let accReport = ''
    let finalSources: SearchResult[] = []
    let finalCitations: Citation[] = []
    let finalSubQuestions: string[] = []

    try {
      for await (const event of streamResearch(query, sessionId)) {
        switch (event.type) {
          case 'agent_start':
            if (event.agent) {
              updateAgent('orchestrator', 'done')
              updateAgent(event.agent, 'active')
              setSession(prev => prev ? {
                ...prev,
                status: event.agent === 'planner' ? 'planning'
                  : event.agent === 'researcher' ? 'researching'
                  : 'writing',
              } : prev)
            }
            break

          case 'agent_done':
            if (event.agent) {
              updateAgent(event.agent, 'done')
              if (event.agent === 'planner' && event.sub_questions) {
                finalSubQuestions = event.sub_questions
                setSession(prev => prev ? { ...prev, subQuestions: event.sub_questions! } : prev)
              }
              if (event.agent === 'researcher' && event.sources) {
                finalSources = event.sources
                setSession(prev => prev ? { ...prev, sources: event.sources! } : prev)
              }
              if (event.agent === 'writer') {
                if (event.report) accReport = event.report
                if (event.citations) finalCitations = event.citations
              }
            }
            break

          case 'token':
            if (event.content) {
              accReport += event.content
              setStreamingReport(accReport)
            }
            break

          case 'done':
            if (event.data) {
              // Only take event report if it's non-empty (don't overwrite streamed content)
              if (event.data.report) accReport = event.data.report
              if (event.data.citations?.length) finalCitations = event.data.citations
              if (event.data.sub_questions?.length) finalSubQuestions = event.data.sub_questions
              if (event.data.sources?.length) finalSources = event.data.sources
            }
            setSession(prev => prev ? {
              ...prev,
              report: accReport,
              citations: finalCitations,
              subQuestions: finalSubQuestions,
              sources: finalSources,
              status: 'done',
              latency: event.data?.latency_s,
            } : prev)
            setStreamingReport('')
            break

          case 'cached':
            if (event.data) {
              setSession(prev => prev ? {
                ...prev,
                report: event.data!.report,
                citations: event.data!.citations,
                subQuestions: event.data!.sub_questions,
                sources: event.data!.sources,
                status: 'done',
              } : prev)
              setAgentStatuses({ orchestrator: 'done', planner: 'done', researcher: 'done', writer: 'done' })
            }
            break

          case 'error':
            setSession(prev => prev ? {
              ...prev,
              status: 'error',
              errorMessage: event.message,
            } : prev)
            setAgentStatuses(prev => {
              const next = { ...prev }
              for (const k of Object.keys(next) as AgentName[]) {
                if (next[k] === 'active') next[k] = 'error'
              }
              return next
            })
            break
        }
      }
    } catch (err) {
      setSession(prev => prev ? {
        ...prev,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Unknown error',
      } : prev)
    }
  }, [])

  const reset = useCallback(() => {
    sessionIdRef.current = uuidv4()
    setSession(null)
    setStreamingReport('')
    setAgentStatuses({ orchestrator: 'idle', planner: 'idle', researcher: 'idle', writer: 'idle' })
  }, [])

  return {
    session,
    agentStatuses,
    streamingReport,
    sessionId: sessionIdRef.current,
    run,
    reset,
  }
}
