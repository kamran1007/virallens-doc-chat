import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

import { env } from "../config/env.js";

export interface TokenPayload {
  userId: string;
}

export function generateToken(userId: string): string {
  return jwt.sign(
    { userId },
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    }
  );
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(
    token,
    env.JWT_SECRET,
    {
      algorithms: ["HS256"],
    }
  );

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    !decoded.userId
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    userId: decoded.userId,
  };
}