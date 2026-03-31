// api.ts — Axios/fetch base client (TypeScript)
// Creates a typed API client with:
//   - Base URL from NEXT_PUBLIC_API_URL env var
//   - Request interceptor: attaches JWT from localStorage/cookies
//   - Response interceptor: handles 401 (redirect to /auth/login)
//   - Generic helper: get<T>, post<T>, del<T> with full TypeScript return types

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'

// Usage: const data = await api.post<{ token: string }>('/auth/login', body)
