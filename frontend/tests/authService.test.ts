import { ApiError, apiRequest } from "../src/services/api";
import {
  getCurrentUser,
  login,
  signup,
} from "../src/services/authService";
import type {
  AuthResponse,
  CurrentUserResponse,
  LoginRequest,
  SignupRequest,
} from "../src/types/auth";

jest.mock("../src/services/api", () => ({
  apiRequest: jest.fn(),
  ApiError: class ApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  },
}));

const apiRequestMock = jest.mocked(apiRequest);

describe("authService", () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it("sends signup to POST /auth/signup with the request body and returns the response", async () => {
    const request: SignupRequest = {
      name: "Riley Example",
      email: "riley@example.com",
      password: "example-password",
    };
    const response: AuthResponse = {
      message: "Signup successful",
      user: { id: "user-1", name: request.name, email: request.email },
    };
    apiRequestMock.mockResolvedValue(response);

    await expect(signup(request)).resolves.toEqual(response);

    expect(apiRequestMock).toHaveBeenCalledWith("/auth/signup", {
      method: "POST",
      body: request,
    });
  });

  it("sends login to POST /auth/login with the request body and returns the response", async () => {
    const request: LoginRequest = {
      email: "riley@example.com",
      password: "example-password",
    };
    const response: AuthResponse = {
      message: "Login successful",
      token: "test-jwt",
      user: { id: "user-1", name: "Riley Example", email: request.email },
    };
    apiRequestMock.mockResolvedValue(response);

    await expect(login(request)).resolves.toEqual(response);

    expect(apiRequestMock).toHaveBeenCalledWith("/auth/login", {
      method: "POST",
      body: request,
    });
  });

  it("gets the current user from GET /auth/me and forwards the JWT", async () => {
    const token = "test-jwt";
    const response: CurrentUserResponse = {
      user: { id: "user-1", name: "Riley Example", email: "riley@example.com" },
    };
    apiRequestMock.mockResolvedValue(response);

    await expect(getCurrentUser(token)).resolves.toEqual(response);

    expect(apiRequestMock).toHaveBeenCalledWith("/auth/me", { token });
  });

  it("propagates API errors to the caller", async () => {
    const error = new ApiError("Invalid email or password", 401);
    apiRequestMock.mockRejectedValue(error);

    await expect(
      login({ email: "riley@example.com", password: "wrong-password" }),
    ).rejects.toBe(error);
  });
});
