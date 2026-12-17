import { apiRequest } from './api'
import type {
  AuthResponse,
  CurrentUserResponse,
  LoginRequest,
  SignupRequest,
} from '../types/auth'

export function signup(data: SignupRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: data,
  })
}

export function login(data: LoginRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: data,
  })
}

export function getCurrentUser(token: string): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>('/auth/me', { token })
}
