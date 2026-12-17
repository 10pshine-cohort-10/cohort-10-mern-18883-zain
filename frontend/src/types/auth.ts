export interface User {
  id: string
  name: string
  email: string
}

export interface SignupRequest {
  name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthResponse {
  message: string
  token?: string
  user: User
}

export interface CurrentUserResponse {
  user: User
}
