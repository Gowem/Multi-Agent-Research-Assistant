import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Upload, X, Loader2, ArrowUp, FileText, Sparkles, Mic, MicOff } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadDocument } from '../lib/api'
import { clsx } from 'clsx'

const EXAMPLES = [
  'What are the latest breakthroughs in cancer immunotherapy?',
  'How does quantum computing threaten current encryption?',
  'What caused the 2008 financial crisis?',
  'Explain how large language models work',
]

// Extend Window for webkit SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

type SpeechRecognition = any

interface ResearchInputProps {
  sessionId: string
  onSubmit: (query: string) => void
  isLoading: boolean
  onReset: () => void
  hasResult: boolean
}

export default function ResearchInput({ sessionId, onSubmit, isLoading, onReset, hasResult }: ResearchInputProps) {
  const [query, setQuery] = useState('')
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle')
  const [uploadMsg, setUploadMsg] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [voiceSupported, setVoiceSupported] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  // Check voice support on mount
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceSupported(false)
    }
    return () => {
      recognitionRef.current?.stop()
    }
  }, [])

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceError('Voice not supported in this browser')
      return
    }

    setVoiceError('')
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => setIsListening(true)

    recognition.onresult = (event: any) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setQuery(transcript)
    }

    recognition.onerror = (event: any) => {
      setIsListening(false)
      if (event.error === 'not-allowed') {
        setVoiceError('Microphone permission denied')
      } else if (event.error === 'no-speech') {
        setVoiceError('No speech detected')
      } else {
        setVoiceError('Voice error: ' + event.error)
      }
      setTimeout(() => setVoiceError(''), 3000)
    }

    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
      // Focus input after voice
      setTimeout(() => inputRef.current?.focus(), 100)
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  const toggleVoice = () => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'], 'text/markdown': ['.md'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDrop: async ([file]) => {
      if (!file) return
      setUploadState('uploading')
      try {
        await uploadDocument(file, sessionId)
        setUploadMsg(`"${file.name}" ready`)
        setUploadState('done')
      } catch (err) {
        setUploadMsg(err instanceof Error ? err.message : 'Upload failed')
        setUploadState('error')
      }
      setTimeout(() => { setUploadState('idle'); setUploadMsg('') }, 5000)
    },
  })

  const submit = (q: string) => {
    if (q.trim() && !isLoading) {
      stopListening()
      onSubmit(q.trim())
      setQuery('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit(query)
    }
  }

  return (
    <div className={clsx('w-full mx-auto transition-all duration-500', hasResult ? 'max-w-3xl' : 'max-w-2xl')}>
      <AnimatePresence>
        {!hasResult && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.4 }}
            className="text-center mb-10"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-6
                bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
            >
              <Sparkles className="w-3 h-3" />
              Multi-Agent Research · Powered by Groq
            </motion.div>

            <h1 className="text-5xl font-bold tracking-tight text-white mb-4 leading-[1.1]">
              Ask anything.<br />
              <span className="text-gradient">Get a full report.</span>
            </h1>
            <p className="text-white/40 text-lg font-light max-w-md mx-auto leading-relaxed">
              Three AI agents plan, search, and write you a clear, cited research report in seconds.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search bar */}
      <div className={clsx(
        'relative rounded-2xl transition-all duration-300',
        isLoading ? 'glow-brand' : '',
        isDragActive ? 'scale-[1.01]' : ''
      )}>
        {/* Listening pulse ring */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                boxShadow: '0 0 0 2px rgba(239,68,68,0.5), 0 0 20px rgba(239,68,68,0.2)',
              }}
            />
          )}
        </AnimatePresence>

        <div className={clsx(
          'flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-300',
          isListening
            ? 'border-red-500/50 bg-red-500/5'
            : isLoading
            ? 'border-indigo-500/60 bg-indigo-500/5'
            : 'border-white/10 bg-white/[0.04] hover:border-white/20 focus-within:border-indigo-500/50 focus-within:bg-indigo-500/5'
        )}>
          {/* Doc upload icon */}
          <div
            {...getRootProps()}
            className={clsx(
              'flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl text-xs font-medium cursor-pointer transition-all',
              uploadState === 'done'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : uploadState === 'error'
                ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                : 'text-white/25 hover:text-white/50 hover:bg-white/5'
            )}
            title={uploadState === 'idle' ? 'Add a document' : uploadMsg}
          >
            <input {...getInputProps()} />
            {uploadState === 'uploading'
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Upload className="w-4 h-4" />}
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? 'Listening… speak now'
                : hasResult
                ? 'Ask a follow-up or new question…'
                : 'What do you want to research?'
            }
            disabled={isLoading}
            className={clsx(
              'flex-1 bg-transparent outline-none text-base transition-colors',
              isListening
                ? 'text-white placeholder:text-red-400/70'
                : 'text-white placeholder:text-white/25'
            )}
            autoFocus
          />

          {/* Right actions */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {hasResult && (
              <button
                onClick={onReset}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium
                  text-white/25 hover:text-white/50 hover:bg-white/5 transition-all"
                title="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Voice button */}
            {voiceSupported && (
              <motion.button
                onClick={toggleVoice}
                disabled={isLoading}
                whileTap={{ scale: 0.9 }}
                className={clsx(
                  'flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-200',
                  isListening
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/40'
                    : 'text-white/30 hover:text-white/60 hover:bg-white/8'
                )}
                title={isListening ? 'Stop listening' : 'Voice input'}
              >
                <AnimatePresence mode="wait">
                  {isListening ? (
                    <motion.div
                      key="listening"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="relative"
                    >
                      <MicOff className="w-4 h-4" />
                      {/* Animated pulse dots */}
                      <motion.span
                        className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-300"
                        animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                    >
                      <Mic className="w-4 h-4" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            )}

            {/* Submit button */}
            <button
              onClick={() => submit(query)}
              disabled={!query.trim() || isLoading}
              className={clsx(
                'flex items-center justify-center w-8 h-8 rounded-xl text-sm font-semibold transition-all duration-200',
                query.trim() && !isLoading
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-white/5 text-white/20 cursor-not-allowed'
              )}
            >
              {isLoading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <ArrowUp className="w-4 h-4" />
              }
            </button>
          </div>
        </div>

        {/* Status pills below input */}
        <AnimatePresence>
          {(uploadState !== 'idle' || voiceError) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute -bottom-8 left-4 flex items-center gap-2"
            >
              {uploadState !== 'idle' && (
                <span className={clsx(
                  'text-xs px-3 py-1 rounded-full',
                  uploadState === 'done' ? 'text-emerald-400 bg-emerald-500/10' :
                  uploadState === 'error' ? 'text-red-400 bg-red-500/10' :
                  'text-white/40 bg-white/5'
                )}>
                  {uploadMsg || (uploadState === 'uploading' ? 'Uploading…' : '')}
                </span>
              )}
              {voiceError && (
                <span className="text-xs px-3 py-1 rounded-full text-red-400 bg-red-500/10">
                  {voiceError}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Example queries */}
      <AnimatePresence>
        {!hasResult && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 flex flex-col gap-3"
          >
            <p className="text-[11px] font-semibold text-white/20 uppercase tracking-widest text-center">
              Try one of these
            </p>
            <div className="grid grid-cols-2 gap-2">
              {EXAMPLES.map(q => (
                <button
                  key={q}
                  onClick={() => submit(q)}
                  className="flex items-start gap-2 px-4 py-3 rounded-xl text-left text-xs text-white/40
                    glass hover:bg-white/8 hover:text-white/70 transition-all duration-200 group"
                >
                  <FileText className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-indigo-400/50 group-hover:text-indigo-400" />
                  <span className="leading-relaxed">{q}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
