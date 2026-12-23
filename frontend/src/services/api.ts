interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  token?: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

const getErrorMessage = (data: unknown, status: number): string => {
  if (typeof data === 'object' && data !== null) {
    if ('errors' in data && Array.isArray(data.errors)) {
      const messages = data.errors.filter(
        (error): error is string => typeof error === 'string',
      )
      if (messages.length > 0) {
        return messages.join(' ')
      }
    }

    if ('message' in data && typeof data.message === 'string') {
      return data.message
    }
  }

  return `Request failed with status ${status}.`
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (!apiBaseUrl) {
    throw new Error('VITE_API_BASE_URL is not configured.')
  }

  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }

  const baseUrl = apiBaseUrl.replace(/\/+$/, '')
  const endpoint = path.replace(/^\/+/, '')
  const response = await fetch(`${baseUrl}/${endpoint}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  let data: unknown
  try {
    data = await response.json()
  } catch {
    if (!response.ok) {
      throw new ApiError(
        getErrorMessage(undefined, response.status),
        response.status,
      )
    }
    throw new Error('The server returned an invalid JSON response.')
  }

  if (!response.ok) {
    throw new ApiError(getErrorMessage(data, response.status), response.status)
  }

  return data as T
}
