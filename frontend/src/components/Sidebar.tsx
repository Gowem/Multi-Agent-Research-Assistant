import { motion, AnimatePresence } from 'framer-motion'
import { Microscope, Plus, Clock, Sparkles, Trash2, X } from 'lucide-react'
import { useState } from 'react'

interface SidebarProps {
  onNew: () => void
  recentQueries?: string[]
  onSelectQuery?: (q: string) => void
  onDeleteQuery?: (q: string) => void
  onClearAll?: () => void
}

export default function Sidebar({ onNew, recentQueries = [], onSelectQuery, onDeleteQuery, onClearAll }: SidebarProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const handleClearAll = () => {
    if (confirmClear) {
      onClearAll?.()
      setConfirmClear(false)
    } else {
      setConfirmClear(true)
      setTimeout(() => setConfirmClear(false), 3000)
    }
  }

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="w-56 flex-shrink-0 flex flex-col border-r border-white/5"
      style={{ background: 'rgba(10,10,15,0.95)' }}
    >
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Microscope className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-white leading-tight">ResearchAI</p>
            <p className="text-[11px] text-white/30 leading-tight">Powered by Groq</p>
          </div>
        </div>
      </div>

      {/* New Research button */}
      <div className="p-3">
        <button
          onClick={onNew}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium
            bg-indigo-600 hover:bg-indigo-500 text-white transition-all duration-200
            shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30"
        >
          <Plus className="w-4 h-4" />
          New Research
        </button>
      </div>

      {/* Recent */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 min-h-0">
        {recentQueries.length > 0 && (
          <>
            {/* Header with Clear All */}
            <div className="flex items-center justify-between px-1 mb-2 mt-2">
              <p className="text-[10px] font-semibold text-white/20 uppercase tracking-widest">Recent</p>
              <button
                onClick={handleClearAll}
                className={`text-[10px] font-medium transition-all duration-200 px-1.5 py-0.5 rounded ${
                  confirmClear
                    ? 'text-red-400 bg-red-500/10 border border-red-500/20'
                    : 'text-white/15 hover:text-white/40'
                }`}
                title="Clear all history"
              >
                {confirmClear ? 'Confirm?' : 'Clear all'}
              </button>
            </div>

            <div className="space-y-0.5">
              <AnimatePresence>
                {recentQueries.map((q, i) => (
                  <motion.div
                    key={q}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.2 }}
                    className="relative group flex items-start gap-0 rounded-lg overflow-hidden"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    {/* Main query button */}
                    <button
                      onClick={() => onSelectQuery?.(q)}
                      className="flex-1 flex items-start gap-2 px-3 py-2 text-left text-xs text-white/50
                        hover:text-white/80 hover:bg-white/5 transition-all duration-150 rounded-lg min-w-0"
                    >
                      <Clock className="w-3 h-3 mt-0.5 flex-shrink-0 text-white/20 group-hover:text-white/40 transition-colors" />
                      <span className="line-clamp-2 leading-relaxed pr-5">{q}</span>
                    </button>

                    {/* Delete button — appears on hover */}
                    <AnimatePresence>
                      {hoveredIndex === i && (
                        <motion.button
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.15 }}
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteQuery?.(q)
                          }}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center
                            w-5 h-5 rounded-md text-white/20 hover:text-red-400 hover:bg-red-500/10
                            transition-all duration-150"
                          title="Remove from history"
                        >
                          <X className="w-3 h-3" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

        {recentQueries.length === 0 && (
          <div className="mt-6 px-1">
            <div className="glass rounded-xl p-3 text-center">
              <Sparkles className="w-5 h-5 text-indigo-400 mx-auto mb-2" />
              <p className="text-[11px] text-white/30 leading-relaxed">
                Your research history will appear here
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-white/5">
        <p className="text-[10px] text-white/15 text-center">Free to use · No sign-up needed</p>
      </div>
    </motion.aside>
  )
}
