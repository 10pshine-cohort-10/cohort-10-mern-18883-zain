import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { AuthProvider } from "../src/context/AuthContext";
import { LoginPage } from "../src/pages/LoginPage";
import { SignupPage } from "../src/pages/SignupPage";
import {
  getCurrentUser,
  login,
  signup,
} from "../src/services/authService";

jest.mock("../src/services/authService", () => ({
  getCurrentUser: jest.fn(),
  login: jest.fn(),
  signup: jest.fn(),
}));

const getCurrentUserMock = jest.mocked(getCurrentUser);
const loginMock = jest.mocked(login);
const signupMock = jest.mocked(signup);

function SignupSuccessRoute() {
  const location = useLocation();
  const state = location.state as { signupSuccess?: string } | null;

  return <p>{state?.signupSuccess ?? "Login route"}</p>;
}

function renderAuthPage(page: "login" | "signup") {
  const initialPath = page === "login" ? "/login" : "/signup";

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/login"
            element={
              page === "login" ? <LoginPage /> : <SignupSuccessRoute />
            }
          />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/notes" element={<p>Notes page destination</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

async function fillValidSignupForm() {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Full name"), "Riley Example");
  await user.type(
    screen.getByLabelText("Email address"),
    "riley@example.com",
  );
  await user.type(
    screen.getByLabelText("Password", { selector: "input" }),
    "example-password",
  );
  await user.type(
    screen.getByLabelText("Confirm password", { selector: "input" }),
    "example-password",
  );

  return user;
}

describe("LoginPage", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    getCurrentUserMock.mockReset();
    loginMock.mockReset();
    signupMock.mockReset();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("renders the login fields", () => {
    renderAuthPage("login");

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Password", { selector: "input" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log in" }),
    ).toBeInTheDocument();
  });

  it("shows required-field validation without calling the login service", async () => {
    const user = userEvent.setup();
    renderAuthPage("login");

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("logs in successfully and navigates to notes", async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      message: "Login successful",
      token: "login-test-token",
      user: {
        id: "user-1",
        name: "Riley Example",
        email: "riley@example.com",
      },
    });
    renderAuthPage("login");

    await user.type(
      screen.getByLabelText("Email address"),
      "riley@example.com",
    );
    await user.type(
      screen.getByLabelText("Password", { selector: "input" }),
      "example-password",
    );
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByText("Notes page destination"),
    ).toBeInTheDocument();
    expect(loginMock).toHaveBeenCalledWith({
      email: "riley@example.com",
      password: "example-password",
    });
    expect(window.sessionStorage.getItem("authToken")).toBe("login-test-token");
  });

  it("shows an API error after a failed login", async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValue(new Error("Invalid email or password"));
    renderAuthPage("login");

    await user.type(
      screen.getByLabelText("Email address"),
      "riley@example.com",
    );
    await user.type(
      screen.getByLabelText("Password", { selector: "input" }),
      "wrong-password",
    );
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(screen.getByRole("button", { name: "Log in" })).toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    renderAuthPage("login");

    const password = screen.getByLabelText("Password", {
      selector: "input",
    });
    expect(password).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));

    expect(password).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toBeInTheDocument();
  });
});

describe("SignupPage", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    getCurrentUserMock.mockReset();
    loginMock.mockReset();
    signupMock.mockReset();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("renders the signup fields", () => {
    renderAuthPage("signup");

    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Password", { selector: "input" }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Confirm password", { selector: "input" }),
    ).toBeInTheDocument();
  });

  it("shows required-field validation without calling the signup service", async () => {
    const user = userEvent.setup();
    renderAuthPage("signup");

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Create a password.")).toBeInTheDocument();
    expect(screen.getByText("Confirm your password.")).toBeInTheDocument();
    expect(signupMock).not.toHaveBeenCalled();
  });

  it("signs up successfully and navigates to login with a success message", async () => {
    signupMock.mockResolvedValue({
      message: "Signup successful",
      user: {
        id: "user-1",
        name: "Riley Example",
        email: "riley@example.com",
      },
    });
    renderAuthPage("signup");
    const user = await fillValidSignupForm();

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText(
        "Signup successful. You can now log in.",
      ),
    ).toBeInTheDocument();
    expect(signupMock).toHaveBeenCalledWith({
      name: "Riley Example",
      email: "riley@example.com",
      password: "example-password",
    });
    expect(loginMock).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("authToken")).toBeNull();
  });

  it("shows an API error after a failed signup", async () => {
    signupMock.mockRejectedValue(
      new Error("An account with this email already exists."),
    );
    renderAuthPage("signup");
    const user = await fillValidSignupForm();

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists.",
    );
  });

  it("toggles password and confirmation visibility", async () => {
    const user = userEvent.setup();
    renderAuthPage("signup");

    const password = screen.getByLabelText("Password", {
      selector: "input",
    });
    const confirmation = screen.getByLabelText("Confirm password", {
      selector: "input",
    });
    expect(password).toHaveAttribute("type", "password");
    expect(confirmation).toHaveAttribute("type", "password");

    const visibilityButtons = screen.getAllByRole("button", {
      name: "Show password",
    });
    await user.click(visibilityButtons[0]);
    await user.click(visibilityButtons[1]);

    expect(password).toHaveAttribute("type", "text");
    expect(confirmation).toHaveAttribute("type", "text");
  });
});
