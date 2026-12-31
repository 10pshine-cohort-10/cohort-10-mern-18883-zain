import { ApiError, apiRequest } from "../src/services/api";

const originalFetchDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "fetch",
);
const fetchMock = jest.fn();

const mockResponse = (
  body: unknown,
  status = 200,
): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe("apiRequest", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    Object.defineProperty(globalThis, "fetch", {
      configurable: true,
      writable: true,
      value: fetchMock,
    });
  });

  afterEach(() => {
    if (originalFetchDescriptor) {
      Object.defineProperty(globalThis, "fetch", originalFetchDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, "fetch");
    }
  });

  it("sends a GET request and parses a successful JSON response", async () => {
    const data = { notes: [] };
    fetchMock.mockResolvedValue(mockResponse(data));

    await expect(apiRequest("/notes")).resolves.toEqual(data);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/api/notes",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("sends a POST body as JSON with the content type header", async () => {
    fetchMock.mockResolvedValue(mockResponse({ id: "note-1" }));

    await apiRequest("/notes", {
      method: "POST",
      body: { title: "Test", content: "Details" },
    });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.body).toBe(
      JSON.stringify({ title: "Test", content: "Details" }),
    );
    expect(options.headers.get("Content-Type")).toBe("application/json");
  });

  it("attaches a Bearer authorization header when a token is provided", async () => {
    fetchMock.mockResolvedValue(mockResponse({ notes: [] }));

    await apiRequest("/notes", { token: "test-token" });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.get("Authorization")).toBe("Bearer test-token");
  });

  it("does not attach authorization when no token is provided", async () => {
    fetchMock.mockResolvedValue(mockResponse({ notes: [] }));

    await apiRequest("/notes");

    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.has("Authorization")).toBe(false);
  });

  it("throws ApiError for a non-2xx response", async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ message: "Unauthorized" }, 401),
    );

    await expect(apiRequest("/notes")).rejects.toMatchObject({
      name: "ApiError",
      message: "Unauthorized",
      status: 401,
    });
  });

  it.each([
    [{ errors: ["Name is required.", "Email is invalid."] }, "Name is required. Email is invalid."],
    [{ message: "Note not found." }, "Note not found."],
    [{}, "Request failed with status 422."],
  ])("extracts a useful message from an error response", async (body, message) => {
    fetchMock.mockResolvedValue(mockResponse(body, 422));

    await expect(apiRequest("/notes")).rejects.toMatchObject({
      message,
      status: 422,
    });
  });

  it("throws a generic error when a successful response contains invalid JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockRejectedValue(new SyntaxError("invalid JSON")),
    });

    await expect(apiRequest("/notes")).rejects.toThrow(
      "The server returned an invalid JSON response.",
    );
  });

  it("uses a generic ApiError when an error response contains invalid JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: jest.fn().mockRejectedValue(new SyntaxError("internal detail")),
    });

    await expect(apiRequest("/notes")).rejects.toEqual(
      expect.objectContaining({
        name: "ApiError",
        message: "Request failed with status 502.",
        status: 502,
      }),
    );
  });

  it("exposes the ApiError message, name, and HTTP status", () => {
    const error = new ApiError("Request rejected", 403);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Request rejected");
    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(403);
  });
});
