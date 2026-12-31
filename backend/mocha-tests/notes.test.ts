import { expect } from "chai";
import request from "supertest";
import sinon, { type SinonSandbox } from "sinon";
import { Types } from "mongoose";
import Note from "../src/models/Note";
import { createTestApp, objectId, tokenFor } from "./setup";

const app = createTestApp();
const firstUserId = objectId();
const secondUserId = objectId();
const noteId = objectId();
const noteDate = new Date("2026-01-02T03:04:05.000Z");

function makeNote(overrides: Record<string, unknown> = {}) {
  return {
    _id: new Types.ObjectId(noteId),
    title: "Test note",
    content: "Note content",
    user: new Types.ObjectId(firstUserId),
    createdAt: noteDate,
    ...overrides,
  };
}

describe("Notes API (Mocha/Chai)", () => {
  let sandbox: SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
  });

  it("creates a note for the authenticated user", async () => {
    const note = makeNote();
    const createNote = sandbox
      .stub(Note, "create")
      .resolves(note as never);

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Test note", content: "Note content" });

    expect(response.status).to.equal(201);
    expect(response.body.note).to.deep.equal({
      id: noteId,
      title: "Test note",
      content: "Note content",
      createdAt: noteDate.toISOString(),
    });
    expect(
      createNote.calledOnceWithExactly({
        title: "Test note",
        content: "Note content",
        user: firstUserId,
      }),
    ).to.equal(true);
  });

  it("retrieves only notes owned by the authenticated user", async () => {
    const note = makeNote();
    const sort = sandbox.stub().resolves([note]);
    const findNotes = sandbox
      .stub(Note, "find")
      .returns({ sort } as never);

    const response = await request(app)
      .get("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).to.equal(200);
    expect(response.body.notes).to.deep.equal([
      {
        id: noteId,
        title: "Test note",
        content: "Note content",
        createdAt: noteDate.toISOString(),
      },
    ]);
    expect(findNotes.calledOnce).to.equal(true);
    expect(findNotes.firstCall.args[0]).to.deep.equal({ user: firstUserId });
    expect(sort.calledOnceWithExactly({ createdAt: -1 })).to.equal(true);
  });

  it("retrieves a note by ID within the owner's scope", async () => {
    const note = makeNote();
    const findNote = sandbox
      .stub(Note, "findOne")
      .resolves(note as never);

    const response = await request(app)
      .get(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).to.equal(200);
    expect(response.body.note.id).to.equal(noteId);
    expect(findNote.calledOnce).to.equal(true);
    expect(findNote.firstCall.args[0]).to.deep.equal({
      _id: noteId,
      user: firstUserId,
    });
  });

  it("updates a note within the owner's scope", async () => {
    const note = makeNote({ title: "Updated title" });
    const updateNote = sandbox
      .stub(Note, "findOneAndUpdate")
      .resolves(note as never);

    const response = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Updated title" });

    expect(response.status).to.equal(200);
    expect(response.body.note.title).to.equal("Updated title");
    expect(updateNote.calledOnce).to.equal(true);
    expect(updateNote.firstCall.args).to.deep.equal([
      { _id: noteId, user: firstUserId },
      { $set: { title: "Updated title" } },
      { new: true, runValidators: true },
    ]);
  });

  it("deletes a note within the owner's scope", async () => {
    const deleteNote = sandbox
      .stub(Note, "findOneAndDelete")
      .resolves(makeNote() as never);

    const response = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal({
      message: "Note deleted successfully.",
    });
    expect(deleteNote.calledOnce).to.equal(true);
    expect(deleteNote.firstCall.args[0]).to.deep.equal({
      _id: noteId,
      user: firstUserId,
    });
  });

  it("prevents another user from reading, updating, or deleting a note", async () => {
    const findNote = sandbox.stub(Note, "findOne").resolves(null);
    const updateNote = sandbox.stub(Note, "findOneAndUpdate").resolves(null);
    const deleteNote = sandbox.stub(Note, "findOneAndDelete").resolves(null);
    const token = tokenFor(secondUserId);

    const getResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${token}`);
    const updateResponse = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Unauthorized update" });
    const deleteResponse = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(getResponse.status).to.equal(404);
    expect(updateResponse.status).to.equal(404);
    expect(deleteResponse.status).to.equal(404);
    expect(findNote.calledOnce).to.equal(true);
    expect(findNote.firstCall.args[0]).to.deep.equal({
      _id: noteId,
      user: secondUserId,
    });
    expect(updateNote.calledOnce).to.equal(true);
    expect(updateNote.firstCall.args).to.deep.equal([
      { _id: noteId, user: secondUserId },
      { $set: { title: "Unauthorized update" } },
      { new: true, runValidators: true },
    ]);
    expect(deleteNote.calledOnce).to.equal(true);
    expect(deleteNote.firstCall.args[0]).to.deep.equal({
      _id: noteId,
      user: secondUserId,
    });
  });

  it("rejects unauthenticated requests and invalid note input", async () => {
    const createNote = sandbox.stub(Note, "create");
    const unauthorized = await request(app).get("/api/notes");
    const invalidCreate = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "   ", content: "Note content" });
    const invalidId = await request(app)
      .get("/api/notes/not-an-object-id")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`);

    expect(unauthorized.status).to.equal(401);
    expect(invalidCreate.status).to.equal(400);
    expect(invalidCreate.body.message).to.equal(
      "Title is required and must be a non-empty string.",
    );
    expect(invalidId.status).to.equal(400);
    expect(invalidId.body.message).to.equal("Invalid note ID.");
    expect(createNote.notCalled).to.equal(true);
  });

  it("returns a generic response when a notes database operation fails", async () => {
    sandbox
      .stub(Note, "create")
      .rejects(new Error("sensitive database connection detail"));

    const response = await request(app)
      .post("/api/notes")
      .set("Authorization", `Bearer ${tokenFor(firstUserId)}`)
      .send({ title: "Test note", content: "Note content" });

    expect(response.status).to.equal(500);
    expect(response.body).to.deep.equal({ message: "Internal server error." });
    expect(JSON.stringify(response.body)).not.to.include(
      "sensitive database connection detail",
    );
  });
});
