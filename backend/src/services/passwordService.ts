import bcrypt from "bcryptjs";
import logger from "../config/logger";

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  try {
    return await bcrypt.hash(password, SALT_ROUNDS);
  } catch (error: unknown) {
    logger.error({ err: error }, "Password hashing failed");
    throw error;
  }
}

export async function comparePassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error: unknown) {
    logger.error({ err: error }, "Password comparison failed");
    throw error;
  }
}
