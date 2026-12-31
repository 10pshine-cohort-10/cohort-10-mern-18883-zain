import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { ApiError } from "../src/services/api";
import { getCurrentUser, login } from "../src/services/authService";
import type {
  AuthResponse,
  CurrentUserResponse,
  User,
} from "../src/types/auth";

jest.mock("../src/services/authService", () => ({
  getCurrentUser: jest.fn(),
  login: jest.fn(),
}));

const getCurrentUserMock = jest.mocked(getCurrentUser);
const loginMock = jest.mocked(login);

const userFixture: User = {
  id: "user-1",
  name: "Riley Example",
  email: "riley@example.com",
};

const authResponse: AuthResponse = {
  message: "Login successful",
  token: "new-test-token",
  user: userFixture,
};

function AuthStateProbe() {
  const { user, token, isLoading, login: loginUser, logout } = useAuth();

  return (
    <section>
      <p>Loading: {isLoading ? "yes" : "no"}</p>
      <p>User: {user?.name ?? "none"}</p>
      <p>Token: {token ?? "none"}</p>
      <button
        type="button"
        onClick={() =>
          void loginUser({
            email: "riley@example.com",
            password: "example-password",
          })
        }
      >
        Log in through context
      </button>
      <button type="button" onClick={logout}>
        Log out through context
      </button>
    </section>
  );
}

function renderAuthProbe() {
  return render(
    <AuthProvider>
      <AuthStateProbe />
    </AuthProvider>,
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    getCurrentUserMock.mockReset();
    loginMock.mockReset();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("starts unauthenticated when no session token is stored", async () => {
    renderAuthProbe();

    await waitFor(() =>
      expect(screen.getByText("Loading: no")).toBeInTheDocument(),
    );
    expect(screen.getByText("User: none")).toBeInTheDocument();
    expect(screen.getByText("Token: none")).toBeInTheDocument();
    expect(getCurrentUserMock).not.toHaveBeenCalled();
  });

  it("restores the user from a valid session token", async () => {
    window.sessionStorage.setItem("authToken", "stored-test-token");
    getCurrentUserMock.mockResolvedValue({ user: userFixture });

    renderAuthProbe();

    await waitFor(() =>
      expect(screen.getByText("User: Riley Example")).toBeInTheDocument(),
    );
    expect(screen.getByText("Token: stored-test-token")).toBeInTheDocument();
    expect(getCurrentUserMock).toHaveBeenCalledWith("stored-test-token");
    expect(screen.getByText("Loading: no")).toBeInTheDocument();
  });

  it.each([401, 404])(
    "clears an invalid or expired session when current-user lookup returns %s",
    async (status) => {
      window.sessionStorage.setItem("authToken", "invalid-test-token");
      getCurrentUserMock.mockRejectedValue(
        new ApiError("Session is no longer valid", status),
      );

      renderAuthProbe();

      await waitFor(() =>
        expect(screen.getByText("Loading: no")).toBeInTheDocument(),
      );
      expect(screen.getByText("User: none")).toBeInTheDocument();
      expect(screen.getByText("Token: none")).toBeInTheDocument();
      expect(window.sessionStorage.getItem("authToken")).toBeNull();
    },
  );

  it("keeps the session loading until current-user lookup completes", async () => {
    window.sessionStorage.setItem("authToken", "stored-test-token");

    let resolveSession!: (response: CurrentUserResponse) => void;
    const pendingSession = new Promise<CurrentUserResponse>((resolve) => {
      resolveSession = resolve;
    });
    getCurrentUserMock.mockReturnValue(pendingSession);

    renderAuthProbe();

    expect(screen.getByText("Loading: yes")).toBeInTheDocument();
    expect(screen.getByText("Token: stored-test-token")).toBeInTheDocument();
    expect(screen.queryByText("User: Riley Example")).not.toBeInTheDocument();

    resolveSession({ user: userFixture });

    await waitFor(() =>
      expect(screen.getByText("Loading: no")).toBeInTheDocument(),
    );
    expect(screen.getByText("User: Riley Example")).toBeInTheDocument();
  });

  it("stores the returned token and user after successful login", async () => {
    loginMock.mockResolvedValue(authResponse);
    const user = userEvent.setup();
    renderAuthProbe();

    await user.click(
      screen.getByRole("button", { name: "Log in through context" }),
    );

    await waitFor(() =>
      expect(screen.getByText("User: Riley Example")).toBeInTheDocument(),
    );
    expect(screen.getByText("Token: new-test-token")).toBeInTheDocument();
    expect(window.sessionStorage.getItem("authToken")).toBe("new-test-token");
    expect(loginMock).toHaveBeenCalledWith({
      email: "riley@example.com",
      password: "example-password",
    });
  });

  it("clears the stored token and user on logout", async () => {
    window.sessionStorage.setItem("authToken", "stored-test-token");
    getCurrentUserMock.mockResolvedValue({ user: userFixture });
    const user = userEvent.setup();

    renderAuthProbe();
    await screen.findByText("User: Riley Example");

    await user.click(
      screen.getByRole("button", { name: "Log out through context" }),
    );

    expect(screen.getByText("User: none")).toBeInTheDocument();
    expect(screen.getByText("Token: none")).toBeInTheDocument();
    expect(window.sessionStorage.getItem("authToken")).toBeNull();
  });
});
