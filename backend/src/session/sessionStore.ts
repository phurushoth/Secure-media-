import crypto from "crypto";
import { SESSION_TTL_SECONDS } from "../config";

export interface Session {
  id: string;
  userId: number;
  encryptionKey: Buffer;
  expiresAt: number;
}

class SessionStore {
  private readonly sessions = new Map<string, Session>();

  create(userId: number, encryptionKey: Buffer): Session {
    const id = crypto.randomUUID();
    const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
    const session: Session = { id, userId, encryptionKey, expiresAt };
    this.sessions.set(id, session);
    return session;
  }

  get(id: string): Session | undefined {
    const session = this.sessions.get(id);
    if (!session) {
      return undefined;
    }
    if (session.expiresAt < Date.now()) {
      this.sessions.delete(id);
      return undefined;
    }
    return session;
  }

  delete(id: string): void {
    this.sessions.delete(id);
  }

  touch(id: string): void {
    const session = this.sessions.get(id);
    if (!session) {
      return;
    }
    session.expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
    this.sessions.set(id, session);
  }
}

export const sessionStore = new SessionStore();

