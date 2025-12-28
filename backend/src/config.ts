import dotenv from "dotenv";

dotenv.config();

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export const JWT_SECRET = requireEnv("JWT_SECRET");
export const SESSION_TTL_SECONDS = Number(process.env.SESSION_TTL ?? "3600");
export const PASSWORD_HASH_ROUNDS = 12;
export const ENCRYPTION_KEY_ITERATIONS = 250_000;
export const ENCRYPTION_KEY_LENGTH = 32;
export const ENCRYPTION_ALGORITHM = "aes-256-gcm";
export const ENCRYPTION_IV_LENGTH = 12;

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "uploads";

export const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500MB per file (supports videos/audio)


