import { NextFunction, Request, Response } from "express";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateSignup = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ errors: ["Request body must be a JSON object."] });
    return;
  }

  const signupData = body as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof signupData.name !== "string" || signupData.name.trim() === "") {
    errors.push("Name is required and must be a non-empty string.");
  }

  if (typeof signupData.email !== "string") {
    errors.push("Email is required and must be a string.");
  } else if (!emailPattern.test(signupData.email)) {
    errors.push("Email must be a valid email address.");
  }

  if (typeof signupData.password !== "string") {
    errors.push("Password is required and must be a string.");
  } else if (signupData.password.trim().length === 0) {
    errors.push("Password must not contain only whitespace.");
  } else if (signupData.password.length < 8) {
    errors.push("Password must be at least 8 characters long.");
  } else if (Buffer.byteLength(signupData.password, "utf8") > 72) {
    errors.push("Password must not exceed 72 bytes.");
  }

  if (errors.length > 0) {
    res.status(400).json({ errors });
    return;
  }

  next();
};

export default validateSignup;
