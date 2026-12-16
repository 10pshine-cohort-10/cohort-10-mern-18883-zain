import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { Types } from "mongoose";
import errorHandler from "../src/middleware/errorHandler";
import Note from "../src/models/Note";
import noteRoutes from "../src/routes/noteRoutes";

const app = express();
app.use(express.json());
app.use("/api/notes", noteRoutes);
app.use(errorHandler);

const testSecret = "notes-api-test-secret";
const firstUserId = new Types.ObjectId().toString();
const secondUserId = new Types.ObjectId().toString();
const noteId = new Types.ObjectId().toString();

const tokenFor = (userId: string): string =>
  jwt.sign({ sub: userId }, testSecret, { expiresIn: "1h" });

const makeNote = (overrides: Record<string, unknown> = {}) => ({
  _id: new Types.ObjectId(noteId),
  title: "Test note",
  content: "Note content",
  user: new Types.ObjectId(firstUserId),
  createdAt: new Date("2026-01-02T03:04:05.000Z"),
  ...overrides,
});

describe("Notes routes", () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = testSecret;
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["POST", "/api/notes"],
    ["GET", "/api/notes"],
    ["GET", `/api/notes/${noteId}`],
    ["PATCH", `/api/notes/${noteId}`],
    ["DELETE", `/api/notes/${noteId}`],
  ])("rejects unauthenticated %s %s requests", async (method, path) => {
    let response;
    if (method === "POST") {
      response = await request(app).post(path).send({ title: "Test" });
    } else if (method === "GET") {
      response = await request(app).get(path);
    } else if (method === "PATCH") {
      response = await request(app).patch(path).send({ title: "Updated" });
    } else {
      response = await request(app).delete(path);
    }

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: "A Bearer token is required." });
  });

  it("rejects a malformed JWT", async () => {
    const response = await request(app)
      .get("/api/notes")
      .set("Authorization", "Bearer not-a-valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: "Invalid or expired token." });
  });

  it("rejects an expired JWT", async () => {
    const expiredToken = jwt.sign({ sub: firstUserId }, testSecret, {
      expiresIn: -1,
    });

    const response = await request(app)
      .get("/api/notes")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: "Invalid or expired token." });
  });

  it("returns a generic JSON error for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .set("Content-Type", "application/json")
      .send('{"title":');

    expect(response.status).toBe(400);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      message: "Invalid JSON request body.",
    });
  });

  it("creates a note for the authenticated user", async () => {
    const note = makeNote();
    const create = jest
      .spyOn(Note, "create")
      .mockResolvedValue(note as never);

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Test note", content: "Note content" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: "Note created successfully.",
      note: {
        id: noteId,
        title: "Test note",
        content: "Note content",
        createdAt: "2026-01-02T03:04:05.000Z",
      },
    });
    expect(create).toHaveBeenCalledWith({
      title: "Test note",
      content: "Note content",
      user: firstUserId,
    });
  });

  it("lists only notes belonging to the authenticated user", async () => {
    const note = makeNote();
    const sort = jest.fn().mockResolvedValue([note]);
    const find = jest
      .spyOn(Note, "find")
      .mockReturnValue({ sort } as never);

    const response = await request(app)
      .get("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).toBe(200);
    expect(response.body.notes).toEqual([
      {
        id: noteId,
        title: "Test note",
        content: "Note content",
        createdAt: "2026-01-02T03:04:05.000Z",
      },
    ]);
    expect(find).toHaveBeenCalledWith({ user: firstUserId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it("returns a generic error when listing notes fails", async () => {
    const sort = jest.fn().mockRejectedValue(new Error("Database unavailable"));
    const find = jest
      .spyOn(Note, "find")
      .mockReturnValue({ sort } as never);

    const response = await request(app)
      .get("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: "Internal server error." });
    expect(find).toHaveBeenCalledWith({ user: firstUserId });
  });

  it("returns a generic error when note creation fails", async () => {
    const create = jest
      .spyOn(Note, "create")
      .mockRejectedValue(new Error("Database unavailable"));

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Test note", content: "Note content" });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: "Internal server error." });
    expect(create).toHaveBeenCalledWith({
      title: "Test note",
      content: "Note content",
      user: firstUserId,
    });
  });

  it("retrieves a note scoped to the authenticated user", async () => {
    const note = makeNote();
    const findOne = jest
      .spyOn(Note, "findOne")
      .mockResolvedValue(note as never);

    const response = await request(app)
      .get(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).toBe(200);
    expect(response.body.note.id).toBe(noteId);
    expect(findOne).toHaveBeenCalledWith({
      _id: noteId,
      user: firstUserId,
    });
  });

  it("returns 404 when the authenticated user requests a nonexistent note", async () => {
    const findOne = jest.spyOn(Note, "findOne").mockResolvedValue(null);

    const response = await request(app)
      .get(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "Note not found." });
    expect(findOne).toHaveBeenCalledWith({
      _id: noteId,
      user: firstUserId,
    });
  });

  it("updates a note scoped to the authenticated user", async () => {
    const note = makeNote({ title: "Updated title" });
    const update = jest
      .spyOn(Note, "findOneAndUpdate")
      .mockResolvedValue(note as never);

    const response = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Updated title" });

    expect(response.status).toBe(200);
    expect(response.body.note.title).toBe("Updated title");
    expect(update).toHaveBeenCalledWith(
      { _id: noteId, user: firstUserId },
      { $set: { title: "Updated title" } },
      { new: true, runValidators: true },
    );
  });

  it("deletes a note scoped to the authenticated user", async () => {
    const note = makeNote();
    const remove = jest
      .spyOn(Note, "findOneAndDelete")
      .mockResolvedValue(note as never);

    const response = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Note deleted successfully." });
    expect(remove).toHaveBeenCalledWith({
      _id: noteId,
      user: firstUserId,
    });
  });

  it.each(["GET", "PATCH", "DELETE"])(
    "does not expose another user's note on %s",
    async (method) => {
      let response;
      if (method === "GET") {
        jest.spyOn(Note, "findOne").mockResolvedValue(null);
        response = await request(app)
          .get(`/api/notes/${noteId}`)
          .set("Authorization", `Bearer ${tokenFor(secondUserId)}`);
        expect(Note.findOne).toHaveBeenCalledWith({
          _id: noteId,
          user: secondUserId,
        });
      } else if (method === "PATCH") {
        jest.spyOn(Note, "findOneAndUpdate").mockResolvedValue(null);
        response = await request(app)
          .patch(`/api/notes/${noteId}`)
          .set("Authorization", `Bearer ${tokenFor(secondUserId)}`)
          .send({ title: "Attempted update" });
        expect(Note.findOneAndUpdate).toHaveBeenCalledWith(
          { _id: noteId, user: secondUserId },
          { $set: { title: "Attempted update" } },
          { new: true, runValidators: true },
        );
      } else {
        jest.spyOn(Note, "findOneAndDelete").mockResolvedValue(null);
        response = await request(app)
          .delete(`/api/notes/${noteId}`)
          .set("Authorization", `Bearer ${tokenFor(secondUserId)}`);
        expect(Note.findOneAndDelete).toHaveBeenCalledWith({
          _id: noteId,
          user: secondUserId,
        });
      }

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: "Note not found." });
    },
  );

  it("rejects an empty title when creating a note", async () => {
    const create = jest.spyOn(Note, "create");

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "   ", content: "Content" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Title is required and must be a non-empty string.",
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects non-string note content", async () => {
    const create = jest.spyOn(Note, "create");

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Test", content: 42 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Content must be a string.");
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects an update with no supported fields", async () => {
    const update = jest.spyOn(Note, "findOneAndUpdate");

    const response = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Provide a title or content to update.");
    expect(update).not.toHaveBeenCalled();
  });

  it.each(["GET", "PATCH", "DELETE"])(
    "rejects an invalid note ID on %s",
    async (method) => {
      let response;
      if (method === "GET") {
        response = await request(app)
          .get("/api/notes/not-an-id")
          .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);
      } else if (method === "PATCH") {
        response = await request(app)
          .patch("/api/notes/not-an-id")
          .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
          .send({ title: "Updated" });
      } else {
        response = await request(app)
          .delete("/api/notes/not-an-id")
          .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);
      }

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid note ID." });
    },
  );
});
