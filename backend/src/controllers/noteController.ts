import type { Request, Response } from "express";
import { Types } from "mongoose";
import logger from "../config/logger";
import Note from "../models/Note";

type NoteIdRequest = Request<{ id: string }, unknown, unknown>;

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const serializeNote = (note: {
  _id: Types.ObjectId;
  title: string;
  content: string;
  createdAt?: unknown;
}) => {
  if (!(note.createdAt instanceof Date)) {
    throw new Error("Note creation timestamp is missing.");
  }

  return {
    id: note._id.toString(),
    title: note.title,
    content: note.content,
    createdAt: note.createdAt.toISOString(),
  };
};

const hasUserId = (req: Request, res: Response): req is Request & { userId: string } => {
  if (!req.userId) {
    res.status(401).json({ message: "Unauthorized." });
    return false;
  }

  return true;
};

const hasValidNoteId = (req: NoteIdRequest, res: Response): boolean => {
  if (!objectIdPattern.test(req.params.id)) {
    res.status(400).json({ message: "Invalid note ID." });
    return false;
  }

  return true;
};

export const createNote = async (
  req: Request<Record<string, string>, unknown, unknown>,
  res: Response
): Promise<void> => {
  if (!hasUserId(req, res)) {
    return;
  }

  if (!isRecord(req.body)) {
    res.status(400).json({ message: "Request body must be a JSON object." });
    return;
  }

  const { title, content } = req.body;

  if (typeof title !== "string" || title.trim().length === 0) {
    res.status(400).json({ message: "Title is required and must be a non-empty string." });
    return;
  }

  if (content !== undefined && typeof content !== "string") {
    res.status(400).json({ message: "Content must be a string." });
    return;
  }

  try {
    const note = await Note.create({
      title,
      content,
      user: req.userId,
    });

    res.status(201).json({
      message: "Note created successfully.",
      note: serializeNote(note),
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to create note");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const getNotes = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!hasUserId(req, res)) {
    return;
  }

  try {
    const notes = await Note.find({ user: req.userId }).sort({ createdAt: -1 });

    res.status(200).json({ notes: notes.map(serializeNote) });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to retrieve notes");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const getNote = async (
  req: NoteIdRequest,
  res: Response
): Promise<void> => {
  if (!hasUserId(req, res)) {
    return;
  }

  if (!hasValidNoteId(req, res)) {
    return;
  }

  try {
    const note = await Note.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!note) {
      res.status(404).json({ message: "Note not found." });
      return;
    }

    res.status(200).json({ note: serializeNote(note) });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to retrieve note");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const updateNote = async (
  req: NoteIdRequest,
  res: Response
): Promise<void> => {
  if (!hasUserId(req, res)) {
    return;
  }

  if (!hasValidNoteId(req, res)) {
    return;
  }

  if (!isRecord(req.body)) {
    res.status(400).json({ message: "Request body must be a JSON object." });
    return;
  }

  const updates: { title?: string; content?: string } = {};
  const hasTitle = Object.prototype.hasOwnProperty.call(req.body, "title");
  const hasContent = Object.prototype.hasOwnProperty.call(req.body, "content");

  if (!hasTitle && !hasContent) {
    res.status(400).json({ message: "Provide a title or content to update." });
    return;
  }

  if (hasTitle) {
    if (
      typeof req.body.title !== "string" ||
      req.body.title.trim().length === 0
    ) {
      res.status(400).json({ message: "Title must be a non-empty string." });
      return;
    }

    updates.title = req.body.title;
  }

  if (hasContent) {
    if (typeof req.body.content !== "string") {
      res.status(400).json({ message: "Content must be a string." });
      return;
    }

    updates.content = req.body.content;
  }

  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!note) {
      res.status(404).json({ message: "Note not found." });
      return;
    }

    res.status(200).json({
      message: "Note updated successfully.",
      note: serializeNote(note),
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to update note");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const deleteNote = async (
  req: NoteIdRequest,
  res: Response
): Promise<void> => {
  if (!hasUserId(req, res)) {
    return;
  }

  if (!hasValidNoteId(req, res)) {
    return;
  }

  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!note) {
      res.status(404).json({ message: "Note not found." });
      return;
    }

    res.status(200).json({ message: "Note deleted successfully." });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to delete note");
    res.status(500).json({ message: "Internal server error." });
  }
};
