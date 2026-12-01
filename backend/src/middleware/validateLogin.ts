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
    loginData.password.trim() === ""
  ) {
    errors.push("Password is required and must be a non-empty string.");
  }

  if (errors.length > 0) {
    res.status(400).json({ errors });
    return;
  }

  next();
};

export default validateLogin;
