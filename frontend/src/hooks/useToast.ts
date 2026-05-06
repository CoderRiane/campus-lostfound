import { useCallback, useSyncExternalStore } from 'react'

type ToastType = 'success' | 'error' | 'info'

type Toast = {
  id: number
  message: string
  type: ToastType
}

let toastId = 1
let toastQueue: Toast[] = []
const listeners = new Set<() => void>()

function emitChange() {
  listeners.forEach(listener => listener())
}

function getSnapshot() {
  return toastQueue
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function setToastQueue(nextQueue: Toast[]) {
  toastQueue = nextQueue
  emitChange()
}

export function useToast() {
  const toasts = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = toastId++
    setToastQueue([...toastQueue, { id, message, type }])
    setTimeout(() => {
      setToastQueue(toastQueue.filter(toast => toast.id !== id))
    }, 3000)
  }, [])

  const removeToast = useCallback((id: number) => {
    setToastQueue(toastQueue.filter(toast => toast.id !== id))
  }, [])

  return { toasts, addToast, removeToast }
}
