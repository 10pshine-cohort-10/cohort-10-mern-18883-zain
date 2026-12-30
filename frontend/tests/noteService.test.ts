import { ApiError, apiRequest } from "../src/services/api";
import {
  createNote,
  deleteNote,
  getNotes,
  updateNote,
} from "../src/services/noteService";
import type { Note, NoteFormValues } from "../src/types/note";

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

const noteValues: NoteFormValues = {
  title: "Test note",
  content: "Remember the details",
};

const note: Note = {
  id: "note-123",
  ...noteValues,
  createdAt: "2026-12-21T12:00:00.000Z",
};

describe("noteService", () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it("fetches notes from GET /notes with the JWT and returns the notes array", async () => {
    const response = { notes: [note] };
    apiRequestMock.mockResolvedValue(response);

    await expect(getNotes("test-jwt")).resolves.toEqual([note]);

    expect(apiRequestMock).toHaveBeenCalledWith("/notes", {
      token: "test-jwt",
    });
  });

  it("creates a note with POST /notes and returns the created note", async () => {
    apiRequestMock.mockResolvedValue({ note });

    await expect(createNote("test-jwt", noteValues)).resolves.toEqual(note);

    expect(apiRequestMock).toHaveBeenCalledWith("/notes", {
      method: "POST",
      body: noteValues,
      token: "test-jwt",
    });
  });

  it("updates a note with PATCH /notes/:id and returns the updated note", async () => {
    apiRequestMock.mockResolvedValue({ note });

    await expect(
      updateNote("test-jwt", "note-123", noteValues),
    ).resolves.toEqual(note);

    expect(apiRequestMock).toHaveBeenCalledWith("/notes/note-123", {
      method: "PATCH",
      body: noteValues,
      token: "test-jwt",
    });
  });

  it("deletes a note with DELETE /notes/:id and resolves without a value", async () => {
    apiRequestMock.mockResolvedValue({ message: "Note deleted successfully." });

    await expect(deleteNote("test-jwt", "note-123")).resolves.toBeUndefined();

    expect(apiRequestMock).toHaveBeenCalledWith("/notes/note-123", {
      method: "DELETE",
      token: "test-jwt",
    });
  });

  it.each([
    ["getNotes", () => getNotes("test-jwt")],
    ["createNote", () => createNote("test-jwt", noteValues)],
    ["updateNote", () => updateNote("test-jwt", "note-123", noteValues)],
    ["deleteNote", () => deleteNote("test-jwt", "note-123")],
  ])("propagates API errors from %s", async (_functionName, callService) => {
    const error = new ApiError("Request failed", 500);
    apiRequestMock.mockRejectedValue(error);

    await expect(callService()).rejects.toBe(error);
  });
});
