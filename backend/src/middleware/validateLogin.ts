import { NextFunction, Request, Response } from "express";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateLogin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ errors: ["Request body must be a JSON object."] });
    return;
  }

  const loginData = body as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof loginData.email !== "string" || loginData.email.trim() === "") {
    errors.push("Email is required and must be a non-empty string.");
  } else if (!emailPattern.test(loginData.email)) {
    errors.push("Email must be a valid email address.");
  }

  if (
    typeof loginData.password !== "string" ||
    loginData.password.trim().length === 0
  ) {
    errors.push("Password is required and must be a non-empty string.");
  } else if (Buffer.byteLength(loginData.password, "utf8") > 72) {
    errors.push("Password must not exceed 72 bytes.");
  }

  if (errors.length > 0) {
    res.status(400).json({ errors });
    return;
  }

  next();
};

export default validateLogin;
