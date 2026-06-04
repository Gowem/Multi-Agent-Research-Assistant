import { motion, AnimatePresence } from 'framer-motion'
import { Brain, Search, PenTool, Cpu, CheckCircle2 } from 'lucide-react'
import type { AgentName, AgentStatus } from '../types'
import { clsx } from 'clsx'

const AGENTS: { name: AgentName; label: string; icon: React.ReactNode; color: string }[] = [
  { name: 'orchestrator', label: 'Starting', icon: <Cpu className="w-4 h-4" />, color: 'indigo' },
  { name: 'planner',      label: 'Planning', icon: <Brain className="w-4 h-4" />, color: 'violet' },
  { name: 'researcher',   label: 'Searching', icon: <Search className="w-4 h-4" />, color: 'purple' },
  { name: 'writer',       label: 'Writing', icon: <PenTool className="w-4 h-4" />, color: 'fuchsia' },
]

const colorMap: Record<string, { ring: string; bg: string; text: string; dot: string }> = {
  indigo:  { ring: 'ring-indigo-500/50',  bg: 'bg-indigo-500/15',  text: 'text-indigo-300',  dot: 'bg-indigo-400' },
  violet:  { ring: 'ring-violet-500/50',  bg: 'bg-violet-500/15',  text: 'text-violet-300',  dot: 'bg-violet-400' },
  purple:  { ring: 'ring-purple-500/50',  bg: 'bg-purple-500/15',  text: 'text-purple-300',  dot: 'bg-purple-400' },
  fuchsia: { ring: 'ring-fuchsia-500/50', bg: 'bg-fuchsia-500/15', text: 'text-fuchsia-300', dot: 'bg-fuchsia-400' },
}

interface StepProps {
  agent: typeof AGENTS[0]
  status: AgentStatus
  isLast: boolean
}

function Step({ agent, status, isLast }: StepProps) {
  const c = colorMap[agent.color]
  const isActive = status === 'active'
  const isDone = status === 'done'

  return (
    <div className="flex items-center gap-1 flex-1 min-w-0">
      <div className="flex flex-col items-center gap-1.5 min-w-0">
        {/* Icon bubble */}
        <div className={clsx(
          'w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-500',
          isActive && `ring-2 ${c.ring} ${c.bg} ${c.text}`,
          isDone && 'bg-emerald-500/15 text-emerald-400 ring-2 ring-emerald-500/30',
          !isActive && !isDone && 'bg-white/5 text-white/20'
        )}>
          {isDone
            ? <CheckCircle2 className="w-4 h-4" />
            : agent.icon}
        </div>

        {/* Label + pulse */}
        <div className="flex items-center gap-1">
          {isActive && (
            <span className={clsx('w-1.5 h-1.5 rounded-full animate-pulse flex-shrink-0', c.dot)} />
          )}
          <span className={clsx(
            'text-[10px] font-semibold whitespace-nowrap transition-colors duration-300',
            isActive && c.text,
            isDone && 'text-emerald-400',
            !isActive && !isDone && 'text-white/20'
          )}>
            {agent.label}
          </span>
        </div>
      </div>

      {/* Connector line */}
      {!isLast && (
        <div className={clsx(
          'flex-1 h-px mx-2 transition-all duration-700',
          isDone ? 'bg-emerald-500/40' : 'bg-white/8'
        )} />
      )}
    </div>
  )
}

interface AgentPipelineProps {
  statuses: Record<AgentName, AgentStatus>
}

export default function AgentPipeline({ statuses }: AgentPipelineProps) {
  const activeAgent = AGENTS.find(a => statuses[a.name] === 'active')

  const statusMessages: Record<string, string> = {
    orchestrator: 'Getting ready…',
    planner: 'Breaking your question into focused sub-questions…',
    researcher: 'Searching the web and your documents for relevant sources…',
    writer: 'Reading the sources and writing your report…',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl px-5 py-4"
    >
      <div className="flex items-center gap-1">
        {AGENTS.map((agent, i) => (
          <Step
            key={agent.name}
            agent={agent}
            status={statuses[agent.name]}
            isLast={i === AGENTS.length - 1}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeAgent && (
          <motion.p
            key={activeAgent.name}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="text-xs text-white/35 mt-3 pl-1"
          >
            {statusMessages[activeAgent.name]}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
