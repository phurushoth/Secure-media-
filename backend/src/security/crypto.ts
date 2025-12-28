import crypto from "crypto";
import bcrypt from "bcrypt";
import {
  ENCRYPTION_ALGORITHM,
  ENCRYPTION_IV_LENGTH,
  ENCRYPTION_KEY_ITERATIONS,
  ENCRYPTION_KEY_LENGTH,
  PASSWORD_HASH_ROUNDS,
} from "../config";

export const generateSalt = (length = 16): Buffer => crypto.randomBytes(length);

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
};

export const verifyPassword = async (
  password: string,
  hash: string,
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const hashSecurityAnswer = async (
  answer: string,
): Promise<string> => {
  return bcrypt.hash(answer, PASSWORD_HASH_ROUNDS);
};

export const verifySecurityAnswer = async (
  answer: string,
  hash: string,
): Promise<boolean> => {
  return bcrypt.compare(answer, hash);
};

export const deriveEncryptionKey = (
  password: string,
  salt: Buffer,
): Buffer => {
  return crypto.pbkdf2Sync(
    password,
    salt,
    ENCRYPTION_KEY_ITERATIONS,
    ENCRYPTION_KEY_LENGTH,
    "sha512",
  );
};

export const encryptBuffer = (
  buffer: Buffer,
  key: Buffer,
): { encrypted: Buffer; iv: Buffer; authTag: Buffer } => {
  const iv = crypto.randomBytes(ENCRYPTION_IV_LENGTH);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { encrypted, iv, authTag };
};

export const decryptBuffer = (
  buffer: Buffer,
  key: Buffer,
  iv: Buffer,
  authTag: Buffer,
): Buffer => {
  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(buffer), decipher.final()]);
};

