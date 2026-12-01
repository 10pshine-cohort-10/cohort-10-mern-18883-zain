import type { Request, Response } from "express";
import User from "../models/User";
import { comparePassword, hashPassword } from "../services/passwordService";
import { generateToken } from "../services/tokenService";
import logger from "../config/logger";

interface SignupRequestBody {
  name: string;
  email: string;
  password: string;
}

type SignupRequest = Request<Record<string, string>, unknown, SignupRequestBody>;

interface LoginRequestBody {
  email: string;
  password: string;
}

type LoginRequest = Request<Record<string, string>, unknown, LoginRequestBody>;

export const signup = async (
  req: SignupRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }

    logger.error({ err: error }, "Signup failed");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const login = async (
  req: LoginRequest,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await comparePassword(password, user.password))) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Login failed");
    res.status(500).json({ message: "Internal server error." });
  }
};

export const getCurrentUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized." });
    return;
  }

  try {
    const user = await User.findById(userId).select("name email");

    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    res.status(200).json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to retrieve authenticated user");
    res.status(500).json({ message: "Internal server error." });
  }
};
