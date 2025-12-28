import { NextFunction, Request, Response } from "express";
import { sessionStore } from "../session/sessionStore";

declare module "express-serve-static-core" {
  interface Request {
    sessionUser?: {
      userId: number;
      encryptionKey: Buffer;
      sessionId: string;
    };
  }
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const header = req.header("Authorization");
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const sessionId = header.substring("Bearer ".length).trim();
  if (!sessionId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const session = sessionStore.get(sessionId);
  if (!session) {
    return res.status(401).json({ error: "Invalid or expired session" });
  }

  sessionStore.touch(sessionId);
  req.sessionUser = {
    userId: session.userId,
    encryptionKey: session.encryptionKey,
    sessionId,
  };
  return next();
};

