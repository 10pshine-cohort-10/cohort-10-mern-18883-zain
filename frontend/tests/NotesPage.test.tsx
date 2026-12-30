import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { NotesPage } from "../src/pages/NotesPage";
import { useAuth } from "../src/context/AuthContext";
import {
  createNote,
  deleteNote,
  getNotes,
  updateNote,
} from "../src/services/noteService";
import type { Note } from "../src/types/note";

jest.mock("../src/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));
jest.mock("../src/services/noteService", () => ({
  createNote: jest.fn(),
  deleteNote: jest.fn(),
  getNotes: jest.fn(),
  updateNote: jest.fn(),
}));
jest.mock("../src/pages/NotesDashboard.css", () => ({}));

const useAuthMock = jest.mocked(useAuth);
const getNotesMock = jest.mocked(getNotes);
const createNoteMock = jest.mocked(createNote);
const updateNoteMock = jest.mocked(updateNote);
const deleteNoteMock = jest.mocked(deleteNote);

const firstNote: Note = {
  id: "note-1",
  title: "Planning",
  content: "Prepare the sprint meeting",
  createdAt: "2026-12-20T10:00:00.000Z",
};

const secondNote: Note = {
  id: "note-2",
  title: "Shopping list",
  content: "Apples and bread",
  createdAt: "2026-12-19T10:00:00.000Z",
};

const authenticatedContext = {
  user: {
    id: "user-1",
    name: "Riley Example",
    email: "riley@example.com",
  },
  token: "test-jwt",
  isLoading: false,
  login: jest.fn(),
  logout: jest.fn(),
};

function renderNotesPage() {
  return render(
    <MemoryRouter initialEntries={["/notes"]}>
      <Routes>
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/login" element={<p>Login page destination</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("NotesPage", () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue(authenticatedContext);
    getNotesMock.mockReset();
    createNoteMock.mockReset();
    updateNoteMock.mockReset();
    deleteNoteMock.mockReset();
    authenticatedContext.logout.mockReset();
  });

  it("shows loading state while fetching notes, then displays notes and the user name", async () => {
    let resolveNotes!: (notes: Note[]) => void;
    const pendingNotes = new Promise<Note[]>((resolve) => {
      resolveNotes = resolve;
    });
    getNotesMock.mockReturnValue(pendingNotes);

    renderNotesPage();

    expect(screen.getByText("Loading your notes...")).toBeInTheDocument();
    expect(getNotesMock).toHaveBeenCalledWith("test-jwt");

    resolveNotes([firstNote]);

    expect(await screen.findByRole("heading", { name: "Planning" })).toBeInTheDocument();
    expect(screen.getByText("Riley Example")).toBeInTheDocument();
    expect(screen.queryByText("Loading your notes...")).not.toBeInTheDocument();
  });

  it("shows an empty state when the user has no notes", async () => {
    getNotesMock.mockResolvedValue([]);

    renderNotesPage();

    expect(
      await screen.findByRole("heading", { name: "Your page is still blank." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create your first note" })).toBeEnabled();
  });

  it("filters notes by title and content", async () => {
    getNotesMock.mockResolvedValue([firstNote, secondNote]);
    const user = userEvent.setup();

    renderNotesPage();
    await screen.findByRole("heading", { name: "Planning" });

    await user.type(
      screen.getByRole("searchbox", { name: "Search notes by title or content" }),
      "MEETING",
    );

    expect(screen.getByRole("heading", { name: "Planning" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Shopping list" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 note")).toBeInTheDocument();
  });

  it("creates a note and displays it after the API succeeds", async () => {
    getNotesMock.mockResolvedValue([]);
    const createdNote: Note = {
      id: "note-new",
      title: "New idea",
      content: "<p><strong>Draft the proposal</strong></p>",
      createdAt: "2026-12-21T11:00:00.000Z",
    };
    createNoteMock.mockResolvedValue(createdNote);
    const user = userEvent.setup();

    renderNotesPage();
    await screen.findByRole("heading", { name: "Your page is still blank." });
    await user.click(screen.getByRole("button", { name: "Create your first note" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Title"), "New idea");
    const editor = screen.getByRole("textbox", { name: "Note content" });
    await user.type(editor, "Draft the proposal");
    await user.keyboard("{Control>}a{/Control}");
    await user.click(screen.getByRole("button", { name: "Bold" }));
    await user.click(screen.getByRole("button", { name: "Save note" }));

    expect(await screen.findByRole("heading", { name: "New idea" })).toBeInTheDocument();
    expect(createNoteMock).toHaveBeenCalledWith("test-jwt", {
      title: "New idea",
      content: "<p><strong>Draft the proposal</strong></p>",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("edits a note and displays the returned note after the API succeeds", async () => {
    getNotesMock.mockResolvedValue([firstNote]);
    const updatedNote: Note = {
      ...firstNote,
      title: "Updated plan",
      content: "Revised meeting agenda",
    };
    updateNoteMock.mockResolvedValue(updatedNote);
    const user = userEvent.setup();

    renderNotesPage();
    const noteHeading = await screen.findByRole("heading", { name: "Planning" });
    const card = noteHeading.closest("article");
    expect(card).not.toBeNull();
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Edit" }));

    await screen.findByRole("dialog");
    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Updated plan");
    const editor = screen.getByRole("textbox", { name: "Note content" });
    await user.clear(editor);
    await user.type(editor, "Revised meeting agenda");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("heading", { name: "Updated plan" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Planning" })).not.toBeInTheDocument();
    expect(updateNoteMock).toHaveBeenCalledWith("test-jwt", "note-1", {
      title: "Updated plan",
      content: "<p>Revised meeting agenda</p>",
    });
  });

  it("reopens and saves existing rich-text formatting", async () => {
    const formattedNote: Note = {
      ...firstNote,
      content:
        '<p style="text-align: center"><strong>Keep bold</strong> and <em>italic</em></p>',
    };
    getNotesMock.mockResolvedValue([formattedNote]);
    updateNoteMock.mockResolvedValue(formattedNote);
    const user = userEvent.setup();

    renderNotesPage();
    const noteHeading = await screen.findByRole("heading", { name: "Planning" });
    const card = noteHeading.closest("article");
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Edit" }));

    const editor = screen.getByRole("textbox", { name: "Note content" });
    expect(editor.querySelector("strong")).toHaveTextContent("Keep bold");
    expect(editor.querySelector("em")).toHaveTextContent("italic");
    expect(editor.querySelector("p")).toHaveStyle({ textAlign: "center" });

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateNoteMock).toHaveBeenCalledWith("test-jwt", "note-1", {
      title: "Planning",
      content:
        '<p style="text-align: center;"><strong>Keep bold</strong> and <em>italic</em></p>',
    });
  });

  it("sanitizes unsafe HTML before rendering note previews", async () => {
    getNotesMock.mockResolvedValue([
      {
        ...firstNote,
        content:
          '<p><strong>Safe text</strong><img src="x" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Unsafe link</a></p>',
      },
    ]);

    renderNotesPage();

    const noteHeading = await screen.findByRole("heading", { name: "Planning" });
    const preview = noteHeading.parentElement?.querySelector(".note-content");
    expect(preview?.querySelector("strong")).toHaveTextContent("Safe text");
    expect(preview?.querySelector("img, script, [onerror]")).toBeNull();
    expect(preview?.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it("deletes a note after confirmation and API success", async () => {
    getNotesMock.mockResolvedValue([firstNote]);
    deleteNoteMock.mockResolvedValue();
    const user = userEvent.setup();

    renderNotesPage();
    await screen.findByRole("heading", { name: "Planning" });
    await user.click(screen.getByRole("button", { name: "Delete Planning" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Planning" }),
      ).not.toBeInTheDocument(),
    );
    expect(deleteNoteMock).toHaveBeenCalledWith("test-jwt", "note-1");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows a loading error and retries fetching notes", async () => {
    getNotesMock
      .mockRejectedValueOnce(new Error("Could not reach notes service"))
      .mockResolvedValueOnce([firstNote]);
    const user = userEvent.setup();

    renderNotesPage();

    expect(
      await screen.findByRole("heading", { name: "Could not load your notes" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Could not reach notes service")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Planning" })).toBeInTheDocument();
    expect(getNotesMock).toHaveBeenCalledTimes(2);
  });

  it("shows create failures and keeps the editor open", async () => {
    getNotesMock.mockResolvedValue([]);
    createNoteMock.mockRejectedValue(new Error("Unable to save note"));
    const user = userEvent.setup();

    renderNotesPage();
    await screen.findByRole("heading", { name: "Your page is still blank." });
    await user.click(screen.getByRole("button", { name: "Create your first note" }));
    await screen.findByRole("dialog");
    await user.type(screen.getByLabelText("Title"), "Failed note");
    await user.click(screen.getByRole("button", { name: "Save note" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to save note");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Failed note" }),
    ).not.toBeInTheDocument();
  });

  it("keeps an existing note and shows an error when editing fails", async () => {
    getNotesMock.mockResolvedValue([firstNote]);
    updateNoteMock.mockRejectedValue(new Error("Unable to update note"));
    const user = userEvent.setup();

    renderNotesPage();
    const noteHeading = await screen.findByRole("heading", { name: "Planning" });
    const card = noteHeading.closest("article");
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Edit" }));
    await screen.findByRole("dialog");
    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Changed title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to update note");
    expect(screen.getByRole("heading", { name: "Planning" })).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps an existing note and shows an error when deletion fails", async () => {
    getNotesMock.mockResolvedValue([firstNote]);
    deleteNoteMock.mockRejectedValue(new Error("Unable to delete note"));
    const user = userEvent.setup();

    renderNotesPage();
    await screen.findByRole("heading", { name: "Planning" });
    await user.click(screen.getByRole("button", { name: "Delete Planning" }));
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to delete note");
    expect(screen.getByRole("heading", { name: "Planning" })).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});
