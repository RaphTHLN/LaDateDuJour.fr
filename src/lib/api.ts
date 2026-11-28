import { useCallback, useEffect, useState } from 'react'
import type { Me } from '../../shared/types.ts'

export class ApiError extends Error {}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
  })
  const isJson = res.headers.get('content-type')?.includes('json')
  const body = isJson ? await res.json() : await res.text()
  if (!res.ok) throw new ApiError((isJson && body?.error) || 'Le serveur ne répond pas, réessaie dans un instant')
  return body as T
}

export function useApi<T>(url: string | null) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null, error: null, loading: !!url,
  })

  useEffect(() => {
    if (!url) return
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    api<T>(url)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e: Error) => alive && setState({ data: null, error: e.message, loading: false }))
    return () => { alive = false }
  }, [url])

  return state
}

/** Utilisateur connecté (null si déconnecté). */
export function useMe() {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const refresh = useCallback(() => api<Me | null>('/api/me').then(setMe).catch(() => setMe(null)), [])
  useEffect(() => { refresh() }, [refresh])
  return { me, setMe, refresh }
}
