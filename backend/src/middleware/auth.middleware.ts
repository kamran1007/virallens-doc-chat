import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/app-error.js";

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next(
      new AppError("Authentication required", 401)
    );
  }

  const [scheme, token, ...rest] = authorization.split(" ");

  if (
    scheme.toLowerCase() !== "bearer" ||
    !token ||
    rest.length > 0
  ) {
    return next(
      new AppError("Invalid authorization header", 401)
    );
  }

  try {
    const payload = verifyToken(token);

    req.user = {
      userId: payload.userId,
    };

    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
}