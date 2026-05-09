'use client'

import * as React from 'react'
import * as Toast from '@radix-ui/react-toast'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ToastMessage {
  id: string
  title: string
  description?: string
  variant?: 'default' | 'success' | 'error'
}

const toastQueue: ToastMessage[] = []
type ToastListener = (toasts: ToastMessage[]) => void
const listeners: ToastListener[] = []

export function toast({ title, description, variant = 'default' }: Omit<ToastMessage, 'id'>) {
  const id = Math.random().toString(36).slice(2)
  toastQueue.push({ id, title, description, variant })
  listeners.forEach((l) => l([...toastQueue]))
  setTimeout(() => {
    const idx = toastQueue.findIndex((t) => t.id === id)
    if (idx !== -1) toastQueue.splice(idx, 1)
    listeners.forEach((l) => l([...toastQueue]))
  }, 4000)
}

export function Toaster() {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([])

  React.useEffect(() => {
    const listener: ToastListener = (t) => setToasts(t)
    listeners.push(listener)
    return () => { const idx = listeners.indexOf(listener); if (idx !== -1) listeners.splice(idx, 1) }
  }, [])

  return (
    <Toast.Provider swipeDirection="right">
      {toasts.map((t) => (
        <Toast.Root
          key={t.id}
          className={cn(
            'flex items-start gap-3 rounded-xl border p-4 shadow-xl min-w-[300px] max-w-[400px] animate-in slide-in-from-bottom-2',
            t.variant === 'success' && 'border-emerald-500/30 bg-slate-900',
            t.variant === 'error' && 'border-red-500/30 bg-slate-900',
            t.variant === 'default' && 'border-slate-700 bg-slate-900'
          )}
        >
          <div className="flex-1">
            <Toast.Title className="text-sm font-semibold text-slate-100">{t.title}</Toast.Title>
            {t.description && <Toast.Description className="mt-1 text-xs text-slate-400">{t.description}</Toast.Description>}
          </div>
          <Toast.Close className="text-slate-400 hover:text-slate-100">
            <X className="h-4 w-4" />
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2" />
    </Toast.Provider>
  )
}
