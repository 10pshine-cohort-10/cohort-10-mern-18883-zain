import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../services/api'
import {
  getCurrentUser,
  login as loginRequest,
} from '../services/authService'
import type { LoginRequest, User } from '../types/auth'

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (credentials: LoginRequest) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const TOKEN_STORAGE_KEY = 'authToken'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    const restoreSession = async () => {
      const storedToken = window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
      if (!storedToken) {
        setIsLoading(false)
        return
      }

      setToken(storedToken)

      try {
        const response = await getCurrentUser(storedToken)
        if (isMounted) {
          setUser(response.user)
        }
      } catch (error: unknown) {
        if (isMounted) {
          if (
            error instanceof ApiError &&
            (error.status === 401 || error.status === 404)
          ) {
            window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
            setToken(null)
          }
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  const login = async (credentials: LoginRequest): Promise<void> => {
    const response = await loginRequest(credentials)
    if (!response.token) {
      throw new Error('Login response did not include an authentication token.')
    }

    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, response.token)
    setToken(response.token)
    setUser(response.user)
  }

  const logout = (): void => {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}
