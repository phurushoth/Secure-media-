import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import {
  decryptBuffer,
  deriveEncryptionKey,
  encryptBuffer,
  generateSalt,
  hashPassword,
  hashSecurityAnswer,
  verifyPassword,
  verifySecurityAnswer,
} from "../security/crypto";

export interface SecurityAnswerInput {
  question: string;
  answer: string;
}

const normalizeAnswer = (answer: string): string =>
  answer.trim().toLowerCase();

const deriveRecoveryKey = (answers: string[], salt: Buffer): Buffer => {
  const material = answers.map(normalizeAnswer).join("|");
  return deriveEncryptionKey(material, salt);
};

export const registerUser = async (
  username: string,
  password: string,
  securityAnswers: SecurityAnswerInput[],
  email?: string,
) => {
  if (securityAnswers.length !== 5) {
    throw new Error("Exactly five security questions are required.");
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    throw new Error("User already exists.");
  }

  if (email) {
    const emailExists = await prisma.user.findUnique({ where: { email } });
    if (emailExists) {
      throw new Error("Email already registered.");
    }
  }

  const passwordHash = await hashPassword(password);
  const encryptionSalt = generateSalt();
  const recoverySalt = generateSalt();
  const passwordKey = deriveEncryptionKey(password, encryptionSalt);
  const recoveryKey = deriveRecoveryKey(
    securityAnswers.map(({ answer }) => answer),
    recoverySalt,
  );

  const masterKey = crypto.randomBytes(32);
  const passwordEncrypted = encryptBuffer(masterKey, passwordKey);
  const recoveryEncrypted = encryptBuffer(masterKey, recoveryKey);

  const hashedAnswers = await Promise.all(
    securityAnswers.map(async ({ question, answer }) => ({
      question,
      answerHash: await hashSecurityAnswer(normalizeAnswer(answer)),
    })),
  );

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.create({
      data: {
        username,
        email: email || null,
        emailVerified: email ? false : false,
        passwordHash,
        encryptionSalt: encryptionSalt.toString("base64"),
        masterKeyCiphertext: passwordEncrypted.encrypted.toString("base64"),
        masterKeyIv: passwordEncrypted.iv.toString("base64"),
        masterKeyAuthTag: passwordEncrypted.authTag.toString("base64"),
        recoverySalt: recoverySalt.toString("base64"),
        recoveryKeyCiphertext: recoveryEncrypted.encrypted.toString("base64"),
        recoveryKeyIv: recoveryEncrypted.iv.toString("base64"),
        recoveryKeyAuthTag: recoveryEncrypted.authTag.toString("base64"),
        failedLoginAttempts: 0,
      },
    });

    await tx.securityQuestion.createMany({
      data: hashedAnswers.map(({ question, answerHash }) => ({
        question,
        answerHash,
        userId: user.id,
      })),
    });
  });
};

export const validateLogin = async (
  username: string,
  password: string,
) => {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { securityAnswers: true },
  });
  if (!user) {
    throw new Error("Invalid credentials.");
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    const newAttempts = user.failedLoginAttempts + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: newAttempts,
        lastFailedLogin: new Date(),
      },
    });

    if (newAttempts >= 3) {
      // Intrusion alert - in production, send email here
      throw new Error("Multiple failed login attempts detected. Account temporarily locked.");
    }

    throw new Error("Invalid credentials.");
  }

  // Reset failed attempts on successful login
  if (user.failedLoginAttempts > 0) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0 },
    });
  }

  const encryptionSalt = Buffer.from(user.encryptionSalt, "base64");
  const passwordKey = deriveEncryptionKey(password, encryptionSalt);
  const masterKey = decryptBuffer(
    Buffer.from(user.masterKeyCiphertext, "base64"),
    passwordKey,
    Buffer.from(user.masterKeyIv, "base64"),
    Buffer.from(user.masterKeyAuthTag, "base64"),
  );

  return { user, masterKey };
};

export const resetPasswordWithSecurityAnswers = async (
  username: string,
  answers: string[],
  newPassword: string,
) => {
  if (answers.length !== 5) {
    throw new Error("Exactly five answers are required.");
  }

  const user = await prisma.user.findUnique({
    where: { username },
    include: { securityAnswers: true },
  });

  if (!user) {
    throw new Error("User not found.");
  }

  const sortedAnswers = [...user.securityAnswers].sort(
    (a, b) => a.id - b.id,
  );

  if (sortedAnswers.length !== 5) {
    throw new Error("Security answers are not properly configured.");
  }

  for (let i = 0; i < sortedAnswers.length; i += 1) {
    const stored = sortedAnswers[i]!;
    const provided = answers[i];
    if (typeof provided !== "string") {
      throw new Error("Security answers do not match.");
    }
    const isValid = await verifySecurityAnswer(
      normalizeAnswer(provided),
      stored.answerHash,
    );
    if (!isValid) {
      throw new Error("Security answers do not match.");
    }
  }

  const recoverySalt = Buffer.from(user.recoverySalt, "base64");
  const recoveryKey = deriveRecoveryKey(answers, recoverySalt);
  const masterKey = decryptBuffer(
    Buffer.from(user.recoveryKeyCiphertext, "base64"),
    recoveryKey,
    Buffer.from(user.recoveryKeyIv, "base64"),
    Buffer.from(user.recoveryKeyAuthTag, "base64"),
  );

  const newPasswordHash = await hashPassword(newPassword);
  const newEncryptionSalt = generateSalt();
  const passwordKey = deriveEncryptionKey(newPassword, newEncryptionSalt);
  const passwordEncrypted = encryptBuffer(masterKey, passwordKey);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newPasswordHash,
      encryptionSalt: newEncryptionSalt.toString("base64"),
      masterKeyCiphertext: passwordEncrypted.encrypted.toString("base64"),
      masterKeyIv: passwordEncrypted.iv.toString("base64"),
      masterKeyAuthTag: passwordEncrypted.authTag.toString("base64"),
    },
  });
};

export const resetPasswordWithEmail = async (
  email: string,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.email) {
    throw new Error("Email not found.");
  }

  const newPasswordHash = await hashPassword(newPassword);
  const newEncryptionSalt = generateSalt();
  const passwordKey = deriveEncryptionKey(newPassword, newEncryptionSalt);
  
  // Re-encrypt master key with new password
  const recoverySalt = Buffer.from(user.recoverySalt, "base64");
  // For email recovery, we need to use a different approach
  // In production, send a reset token via email instead
  const recoveryKey = deriveRecoveryKey(["email-recovery"], recoverySalt);
  const masterKey = decryptBuffer(
    Buffer.from(user.recoveryKeyCiphertext, "base64"),
    recoveryKey,
    Buffer.from(user.recoveryKeyIv, "base64"),
    Buffer.from(user.recoveryKeyAuthTag, "base64"),
  );

  const passwordEncrypted = encryptBuffer(masterKey, passwordKey);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newPasswordHash,
      encryptionSalt: newEncryptionSalt.toString("base64"),
      masterKeyCiphertext: passwordEncrypted.encrypted.toString("base64"),
      masterKeyIv: passwordEncrypted.iv.toString("base64"),
      masterKeyAuthTag: passwordEncrypted.authTag.toString("base64"),
      failedLoginAttempts: 0,
    },
  });
};

export const listSecurityQuestions = async (username: string) => {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { securityAnswers: true },
  });
  if (!user) {
    throw new Error("User not found.");
  }
  return user.securityAnswers
    .sort((a, b) => a.id - b.id)
    .map(({ question }) => question);
};

