import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { healthCheck } from '../lib/api'
import { clsx } from 'clsx'

interface StatusBarProps {
  status: string
  isLoading: boolean
}

export default function StatusBar({ status, isLoading }: StatusBarProps) {
  const [apiOnline, setApiOnline] = useState<boolean | null>(null)

  useEffect(() => {
    healthCheck().then(setApiOnline)
    const id = setInterval(() => healthCheck().then(setApiOnline), 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex items-center justify-between px-5 py-2 border-b border-white/5 text-[11px]"
      style={{ background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(8px)' }}>

      <AnimatePresence mode="wait">
        <motion.span
          key={status}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          className={clsx(
            'font-medium',
            status === 'error' ? 'text-red-400' :
            status === 'done' ? 'text-emerald-400' :
            isLoading ? 'text-indigo-400' : 'text-white/20'
          )}
        >
          {status === 'idle' ? 'Ready' :
           status === 'planning' ? 'Planner is working…' :
           status === 'researching' ? 'Searching the web…' :
           status === 'writing' ? 'Writing your report…' :
           status === 'done' ? 'Done' :
           status === 'error' ? 'Something went wrong' : status}
        </motion.span>
      </AnimatePresence>

      <div className="flex items-center gap-1.5">
        {apiOnline === null ? (
          <span className="text-white/15">Connecting…</span>
        ) : apiOnline ? (
          <>
            <Wifi className="w-3 h-3 text-emerald-400" />
            <span className="text-emerald-400/60">Connected</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3 h-3 text-red-400/60" />
            <span className="text-red-400/60">Backend offline</span>
          </>
        )}
      </div>
    </div>
  )
}
