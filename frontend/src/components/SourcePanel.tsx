import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink, Globe, BookOpen, BarChart2 } from 'lucide-react'
import { useState } from 'react'
import type { SearchResult } from '../types'
import { clsx } from 'clsx'

interface SourceCardProps {
  source: SearchResult
  index: number
}

function SourceCard({ source, index }: SourceCardProps) {
  const [expanded, setExpanded] = useState(false)
  const score = Math.round(source.relevance_score * 100)
  const isDoc = source.result_type === 'rag'

  const scoreColor =
    score >= 70 ? 'text-emerald-400' :
    score >= 40 ? 'text-amber-400' : 'text-white/30'

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="glass-light rounded-xl overflow-hidden hover:bg-white/8 transition-all duration-200"
    >
      <div className="p-3">
        <div className="flex items-start gap-2">
          <div className={clsx(
            'flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center mt-0.5',
            isDoc ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'
          )}>
            {isDoc ? <BookOpen className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 justify-between">
              <p className="text-[11px] font-semibold text-white/60 truncate">[{index + 1}] {source.source}</p>
              <span className={clsx('flex-shrink-0 text-[10px] font-bold', scoreColor)}>
                {score}%
              </span>
            </div>

            {source.url && (
              <a href={source.url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-[10px] text-indigo-400/50 hover:text-indigo-400 mt-0.5 truncate group">
                <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                <span className="truncate">{source.url.replace(/^https?:\/\//, '')}</span>
              </a>
            )}

            <p className={clsx('text-[11px] text-white/30 mt-1.5 leading-relaxed', !expanded && 'line-clamp-2')}>
              {source.content}
            </p>

            {source.content.length > 100 && (
              <button onClick={() => setExpanded(e => !e)}
                className="text-[10px] text-indigo-400/50 hover:text-indigo-400 mt-1 transition-colors">
                {expanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

interface SourcePanelProps {
  sources: SearchResult[]
  subQuestions: string[]
}

export default function SourcePanel({ sources, subQuestions }: SourcePanelProps) {
  const webCount = sources.filter(s => s.result_type === 'web').length
  const ragCount = sources.filter(s => s.result_type === 'rag').length

  return (
    <div className="h-full flex flex-col gap-5">
      {/* Sub-questions */}
      {subQuestions.length > 0 && (
        <div>
          <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-2">Questions explored</p>
          <div className="space-y-1.5">
            {subQuestions.map((q, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-start gap-2 px-3 py-2 glass rounded-lg"
              >
                <span className="flex-shrink-0 w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400
                  flex items-center justify-center font-bold text-[9px] mt-0.5">{i + 1}</span>
                <span className="text-[11px] text-white/45 leading-relaxed">{q}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Sources */}
      {sources.length > 0 && (
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Sources found</p>
            <div className="flex items-center gap-1">
              <BarChart2 className="w-3 h-3 text-white/20" />
              <span className="text-[10px] text-white/20">{sources.length}</span>
            </div>
          </div>

          {/* Counts */}
          <div className="flex gap-1.5 mb-3">
            {webCount > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {webCount} web
              </span>
            )}
            {ragCount > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
                {ragCount} docs
              </span>
            )}
          </div>

          <div className="space-y-2 overflow-y-auto flex-1 pr-0.5">
            <AnimatePresence>
              {sources.map((s, i) => <SourceCard key={i} source={s} index={i} />)}
            </AnimatePresence>
          </div>
        </div>
      )}

      {sources.length === 0 && subQuestions.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-xs text-white/15 text-center">Sources and sub-questions<br />appear here while researching</p>
        </div>
      )}
    </div>
  )
}
