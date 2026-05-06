const STORAGE_KEY = 'campusLostFoundUser'

export function getStoredUser() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setStoredUser(user: unknown) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(STORAGE_KEY)
  }
}

export function getAuthHeaders(): Record<string, string> {
  const user = getStoredUser()
  return user ? { 'X-User-Id': String(user.id) } : {}
}

export async function requestJson<T = unknown>(url: string, options: RequestInit = {}): Promise<{ response: Response; data: T | null }> {
  const response = await fetch(url, options)
  let data: T | null = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  return { response, data }
}
