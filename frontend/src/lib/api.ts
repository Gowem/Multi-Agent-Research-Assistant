import type { StreamEvent } from '../types'

const API_BASE = '/api'

export async function* streamResearch(
  query: string,
  sessionId: string
): AsyncGenerator<StreamEvent> {
  const response = await fetch(`${API_BASE}/research/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, session_id: sessionId }),
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          yield JSON.parse(line.slice(6)) as StreamEvent
        } catch {
          // skip malformed lines
        }
      }
    }
  }
}

export async function uploadDocument(
  file: File,
  sessionId: string
): Promise<{ message: string; session_id: string }> {
  const form = new FormData()
  form.append('file', file)

  const response = await fetch(`${API_BASE}/upload/${sessionId}`, {
    method: 'POST',
    body: form,
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Upload failed' }))
    throw new Error(err.detail || 'Upload failed')
  }

  return response.json()
}

export async function healthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`)
    return res.ok
  } catch {
    return false
  }
}
