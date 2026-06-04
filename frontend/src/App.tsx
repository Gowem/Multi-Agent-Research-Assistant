import { useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useResearch } from './hooks/useResearch'
import ResearchInput from './components/ResearchInput'
import AgentPipeline from './components/AgentPipeline'
import ReportViewer from './components/ReportViewer'
import SourcePanel from './components/SourcePanel'
import StatusBar from './components/StatusBar'
import Sidebar from './components/Sidebar'

export default function App() {
  const { session, agentStatuses, streamingReport, sessionId, run, reset } = useResearch()
  const [recentQueries, setRecentQueries] = useState<string[]>([])

  const handleSubmit = useCallback((query: string) => {
    run(query)
    setRecentQueries(prev => [query, ...prev.filter(q => q !== query)].slice(0, 8))
  }, [run])

  const handleReset = useCallback(() => {
    reset()
  }, [reset])

  const handleDeleteQuery = useCallback((query: string) => {
    setRecentQueries(prev => prev.filter(q => q !== query))
  }, [])

  const handleClearAll = useCallback(() => {
    setRecentQueries([])
  }, [])

  const isLoading = session?.status === 'planning' || session?.status === 'researching' || session?.status === 'writing'
  const hasReport = !!(session?.report || streamingReport)
  const hasResult = !!session

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0a0a0f' }}>
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-indigo-600/8 blur-3xl" />
        <div className="absolute -bottom-40 -right-20 w-96 h-96 rounded-full bg-purple-600/8 blur-3xl" />
      </div>

      <Sidebar
        onNew={handleReset}
        recentQueries={recentQueries}
        onSelectQuery={q => handleSubmit(q)}
        onDeleteQuery={handleDeleteQuery}
        onClearAll={handleClearAll}
      />

      <div className="flex-1 flex flex-col min-w-0 relative">
        <StatusBar status={session?.status ?? 'idle'} isLoading={isLoading} />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Input + pipeline strip */}
          <div className={`flex-shrink-0 px-6 transition-all duration-500 ${hasResult ? 'pt-4 pb-3' : 'pt-0'}`}>
            <AnimatePresence mode="wait">
              {!hasResult ? (
                /* Centered hero layout */
                <motion.div
                  key="hero"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="min-h-[calc(100vh-40px)] flex items-center justify-center"
                >
                  <ResearchInput
                    sessionId={sessionId}
                    onSubmit={handleSubmit}
                    isLoading={isLoading}
                    onReset={handleReset}
                    hasResult={hasResult}
                  />
                </motion.div>
              ) : (
                /* Compact top bar with input + pipeline */
                <motion.div
                  key="compact"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <ResearchInput
                    sessionId={sessionId}
                    onSubmit={handleSubmit}
                    isLoading={isLoading}
                    onReset={handleReset}
                    hasResult={hasResult}
                  />
                  <AgentPipeline statuses={agentStatuses} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Results area */}
          <AnimatePresence>
            {hasResult && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 overflow-hidden flex border-t border-white/5"
              >
                {/* Main report */}
                <div className="flex-1 overflow-hidden px-8 py-5">
                  {hasReport ? (
                    <ReportViewer
                      report={session?.report ?? ''}
                      streamingReport={streamingReport}
                      citations={session?.citations ?? []}
                      latency={session?.latency}
                      query={session?.query ?? ''}
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto">
                          <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                        </div>
                        <p className="text-sm text-white/25">
                          {session?.status === 'planning' && 'Planning your research…'}
                          {session?.status === 'researching' && 'Gathering sources…'}
                          {session?.status === 'writing' && 'Writing your report…'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Source sidebar */}
                <div className="w-68 flex-shrink-0 border-l border-white/[0.05] px-4 py-5 overflow-hidden" style={{ width: '272px' }}>
                  <SourcePanel
                    sources={session?.sources ?? []}
                    subQuestions={session?.subQuestions ?? []}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error toast */}
        <AnimatePresence>
          {session?.errorMessage && (
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3
                bg-red-950/80 border border-red-500/30 backdrop-blur-xl text-red-300
                text-sm px-5 py-3 rounded-2xl shadow-xl"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              {session.errorMessage}
              <button onClick={handleReset}
                className="ml-2 text-red-400/60 hover:text-red-300 underline transition-colors">
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
