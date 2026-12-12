import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { errorMessage } from '@/lib/errors'

interface Message { text: string; bad: boolean; key: number }
const ToastContext = createContext<{ say: (text: string) => void; fail: (error: unknown) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const say = useCallback((text: string) => setMessage({ text, bad: false, key: Date.now() }), [])
  const fail = useCallback((error: unknown) => setMessage({ text: errorMessage(error), bad: true, key: Date.now() }), [])

  useEffect(() => {
    if (!message) return
    // Como popover queda por encima de las ventanas abiertas, que viven en la capa superior del navegador
    ref.current?.showPopover?.()
    const timer = setTimeout(() => setMessage(null), message.bad ? 7000 : 4000)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <ToastContext value={{ say, fail }}>
      {children}
      <div aria-live="polite">
        {message && (
          <div ref={ref} key={message.key} popover="manual"
            className={`fixed inset-x-4 top-4 bottom-auto mx-auto w-auto max-w-md rounded-lg px-4 py-3 font-semibold text-white shadow-lg ${message.bad ? 'bg-brick' : 'bg-bottle-dark'}`}>
            {message.text}
          </div>
        )}
      </div>
    </ToastContext>
  )
}

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast necesita ToastProvider')
  return value
}
