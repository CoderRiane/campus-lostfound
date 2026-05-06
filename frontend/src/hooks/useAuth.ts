import { useCallback, useSyncExternalStore } from 'react'
import { getStoredUser, setStoredUser } from '@/lib/api'
import type { User } from '@/types'

let currentUser: User | null = getStoredUser()
const listeners = new Set<() => void>()
let storageSyncBound = false

function emitChange() {
  listeners.forEach(listener => listener())
}

function getSnapshot() {
  return currentUser
}

function handleStorageChange() {
  currentUser = getStoredUser()
  emitChange()
}

function ensureStorageSync() {
  if (storageSyncBound || typeof window === 'undefined') return
  window.addEventListener('storage', handleStorageChange)
  storageSyncBound = true
}

function subscribe(listener: () => void) {
  ensureStorageSync()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function updateUser(user: User | null) {
  setStoredUser(user)
  currentUser = user
  emitChange()
}

export function useAuth() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const saveUser = useCallback((u: User | null) => {
    updateUser(u)
  }, [])

  const logout = useCallback(() => {
    updateUser(null)
  }, [])

  const isLoggedIn = !!user
  const isAdmin = user?.role === 'ADMIN'

  return { user, saveUser, logout, isLoggedIn, isAdmin }
}
