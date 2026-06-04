import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useState } from 'react'
import { Copy, CheckCheck, Clock, ExternalLink, ChevronDown, ChevronUp, Zap, Star, ArrowRight } from 'lucide-react'
import type { Citation } from '../types'
import { clsx } from 'clsx'

interface CitationCardProps {
  citation: Citation
}

function CitationCard({ citation }: CitationCardProps) {
  return (
    <motion.a
      href={citation.url || '#'}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]
        hover:bg-white/[0.06] hover:border-indigo-500/20 transition-all duration-200 cursor-pointer group"
    >
      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300
        flex items-center justify-center text-[10px] font-bold mt-0.5 flex-shrink-0">
        {citation.index}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-white/60 group-hover:text-white/80 transition-colors line-clamp-1">
          {citation.title}
        </p>
        {citation.url && (
          <p className="text-[10px] text-indigo-400/50 mt-0.5 truncate">{citation.url.replace(/^https?:\/\//, '')}</p>
        )}
      </div>
      {citation.url && <ExternalLink className="w-3 h-3 text-white/15 group-hover:text-indigo-400/60 flex-shrink-0 mt-1 transition-colors" />}
    </motion.a>
  )
}

// Helper to extract plain text from React children
function childrenToString(children: React.ReactNode): string {
  if (typeof children === 'string') return children
  if (Array.isArray(children)) return children.map(childrenToString).join('')
  if (children && typeof children === 'object' && 'props' in (children as any)) {
    return childrenToString((children as any).props?.children)
  }
  return ''
}

interface ReportViewerProps {
  report: string
  streamingReport: string
  citations: Citation[]
  latency?: number
  query: string
}

export default function ReportViewer({ report, streamingReport, citations, latency, query }: ReportViewerProps) {
  const [copied, setCopied] = useState(false)
  const [citationsOpen, setCitationsOpen] = useState(true)

  const displayReport = report || streamingReport
  const isStreaming = !report && !!streamingReport
  const wordCount = displayReport.split(/\s+/).filter(Boolean).length

  const copy = async () => {
    await navigator.clipboard.writeText(displayReport)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col h-full"
    >
      {/* Meta bar */}
      <div className="flex items-center justify-between mb-5 flex-shrink-0 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-white/80 line-clamp-1">{query}</h2>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-[11px] text-white/25">{wordCount.toLocaleString()} words</span>
              {latency && (
                <span className="flex items-center gap-1 text-[11px] text-white/25">
                  <Clock className="w-3 h-3" />{latency}s
                </span>
              )}
              {isStreaming && (
                <span className="text-[11px] text-indigo-400 animate-pulse">Writing…</span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={copy}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
            bg-white/[0.04] border border-white/[0.08] text-white/40 hover:text-white/70
            hover:bg-white/[0.08] transition-all flex-shrink-0"
        >
          {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto pr-1 pb-4">
        <div className="
          prose prose-invert max-w-none

          prose-p:text-white/65 prose-p:leading-7 prose-p:mb-4 prose-p:text-[15px]

          prose-h1:text-2xl prose-h1:font-extrabold prose-h1:text-white
          prose-h1:tracking-tight prose-h1:mt-0 prose-h1:mb-6

          prose-h2:text-[1.2rem] prose-h2:font-bold prose-h2:text-white
          prose-h2:tracking-tight prose-h2:mt-10 prose-h2:mb-3 prose-h2:first:mt-0
          prose-h2:pb-2 prose-h2:border-b prose-h2:border-white/[0.08]

          prose-h3:text-[1rem] prose-h3:font-semibold prose-h3:text-indigo-300
          prose-h3:mt-7 prose-h3:mb-2 prose-h3:tracking-tight

          prose-li:text-white/65 prose-li:mb-2 prose-li:leading-6 prose-li:text-[15px]
          prose-ul:pl-5 prose-ol:pl-5 prose-ul:mb-4 prose-ol:mb-4

          prose-strong:text-white prose-strong:font-semibold

          prose-a:text-indigo-400 prose-a:no-underline prose-a:font-medium hover:prose-a:underline

          prose-blockquote:not-italic prose-blockquote:border-none
          prose-blockquote:p-0 prose-blockquote:m-0

          prose-code:text-indigo-300 prose-code:bg-indigo-950/60 prose-code:px-1.5 prose-code:py-0.5
          prose-code:rounded prose-code:text-[13px] prose-code:font-mono
          prose-code:before:content-none prose-code:after:content-none
          prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/[0.08] prose-pre:rounded-xl

          prose-hr:border-none prose-hr:p-0 prose-hr:m-0

          prose-table:text-white/55 prose-th:text-white/70 prose-th:border-white/10 prose-td:border-white/[0.07]
        ">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              // H2 — creative section titles
              h2: ({ children }) => {
                const text = childrenToString(children)
                const isTLDR = /^tl;?dr/i.test(text.trim())
                const isKeyTakeaways = /takeaway|key point/i.test(text)
                const isWhatThisMeans = /what this means/i.test(text)
                const isReferences = /^references?$/i.test(text.trim())

                if (isTLDR) {
                  return (
                    <div className="not-prose flex items-center gap-2 mt-2 mb-3">
                      <Zap className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-[0.15em]">TL;DR</span>
                      <div className="flex-1 h-px bg-indigo-500/25" />
                    </div>
                  )
                }
                if (isKeyTakeaways) {
                  return (
                    <h2 className="flex items-center gap-2 text-[1.2rem] font-bold text-emerald-300 tracking-tight mt-10 mb-3 pb-2 border-b border-emerald-500/15">
                      <Star className="w-4 h-4 flex-shrink-0" />
                      {children}
                    </h2>
                  )
                }
                if (isWhatThisMeans) {
                  return (
                    <h2 className="flex items-center gap-2 text-[1.2rem] font-bold text-purple-300 tracking-tight mt-10 mb-3 pb-2 border-b border-purple-500/15">
                      <ArrowRight className="w-4 h-4 flex-shrink-0" />
                      {children}
                    </h2>
                  )
                }
                if (isReferences) {
                  return (
                    <h2 className="text-[0.85rem] font-bold text-white/30 uppercase tracking-widest mt-10 mb-3">
                      {children}
                    </h2>
                  )
                }
                return (
                  <h2 className="text-[1.2rem] font-bold text-white tracking-tight mt-10 mb-3 pb-2 border-b border-white/[0.08] first:mt-0">
                    {children}
                  </h2>
                )
              },

              // H3 — sub-section with accent
              h3: ({ children }) => {
                const text = childrenToString(children)
                const isTLDR = /^tl;?dr/i.test(text.trim())
                if (isTLDR) {
                  return (
                    <div className="not-prose flex items-center gap-2 mt-2 mb-3">
                      <Zap className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-[0.15em]">TL;DR</span>
                      <div className="flex-1 h-px bg-indigo-500/25" />
                    </div>
                  )
                }
                return (
                  <h3 className="text-[1rem] font-semibold text-indigo-300 mt-7 mb-2 tracking-tight">
                    {children}
                  </h3>
                )
              },

              // Blockquote — styled "Notable" card
              blockquote: ({ children }) => (
                <div className="not-prose my-5 border-l-2 border-indigo-500/50
                  bg-gradient-to-r from-indigo-500/8 to-transparent rounded-r-xl py-3 px-5">
                  <div className="text-[10px] font-bold text-indigo-400/70 uppercase tracking-widest mb-2">
                    ✦ Notable
                  </div>
                  <div className="text-white/75 text-[15px] leading-7 italic prose prose-invert prose-sm max-w-none
                    prose-p:text-white/75 prose-p:mb-0 prose-p:leading-7">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{
                      (() => {
                        // Extract raw text for nested rendering
                        const text = childrenToString(children)
                        return text || ''
                      })()
                    }</ReactMarkdown>
                  </div>
                </div>
              ),

              // HR — decorative dot separator
              hr: () => (
                <div className="not-prose my-8 flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/[0.06]" />
                  <div className="flex gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-indigo-500/30" />
                    <span className="w-1 h-1 rounded-full bg-white/15" />
                    <span className="w-1 h-1 rounded-full bg-indigo-500/30" />
                  </div>
                  <div className="flex-1 h-px bg-white/[0.06]" />
                </div>
              ),

              // Paragraphs right after TL;DR heading — give special treatment
              p: ({ children }) => (
                <p className="text-white/65 leading-7 mb-4 text-[15px]">
                  {children}
                </p>
              ),
            }}
          >
            {displayReport}
          </ReactMarkdown>

          {isStreaming && (
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="inline-block w-0.5 h-5 bg-indigo-400 ml-0.5 align-text-bottom rounded-full"
            />
          )}
        </div>

        {/* Citations */}
        {citations.length > 0 && (
          <div className="mt-8 pt-5 border-t border-white/[0.06]">
            <button
              onClick={() => setCitationsOpen(o => !o)}
              className="flex items-center gap-2 text-xs font-semibold text-white/25 hover:text-white/50
                uppercase tracking-widest mb-3 transition-colors"
            >
              {citationsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {citations.length} References
            </button>
            <AnimatePresence>
              {citationsOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  {citations.map(c => <CitationCard key={c.index} citation={c} />)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  )
}
