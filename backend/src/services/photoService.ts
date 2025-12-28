import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { prisma } from "../prisma";
import { encryptBuffer, decryptBuffer } from "../security/crypto";
import { UPLOAD_DIR } from "../config";

export interface PhotoMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
}

const ensureUploadDirectory = async () => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
};

const getStoragePath = (filename: string) =>
  path.join(UPLOAD_DIR, `${filename}.bin`);

export const savePhoto = async (
  userId: number,
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  encryptionKey: Buffer,
) => {
  await ensureUploadDirectory();
  const id = crypto.randomUUID();
  const { encrypted, iv, authTag } = encryptBuffer(buffer, encryptionKey);
  const storagePath = getStoragePath(id);
  await fs.writeFile(storagePath, encrypted);

  const photo = await prisma.photo.create({
    data: {
      id,
      originalName,
      mimeType,
      size: buffer.length,
      storagePath,
      iv: iv.toString("base64"),
      authTag: authTag.toString("base64"),
      userId,
    },
  });

  return photo;
};

export const listPhotos = async (userId: number): Promise<PhotoMetadata[]> => {
  const photos = await prisma.photo.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      size: true,
      createdAt: true,
    },
  });

  return photos.map((photo) => ({
    id: photo.id,
    originalName: photo.originalName,
    mimeType: photo.mimeType,
    size: photo.size,
    createdAt: photo.createdAt,
  }));
};

export const loadPhoto = async (
  userId: number,
  photoId: string,
  encryptionKey: Buffer,
) => {
  const photo = await prisma.photo.findUnique({
    where: { id: photoId },
  });

  if (!photo || photo.userId !== userId) {
    throw new Error("Photo not found.");
  }

  const encryptedData = await fs.readFile(photo.storagePath);
  const decrypted = decryptBuffer(
    encryptedData,
    encryptionKey,
    Buffer.from(photo.iv, "base64"),
    Buffer.from(photo.authTag, "base64"),
  );

  return { photo, data: decrypted };
};

export const deletePhoto = async (
  userId: number,
  photoId: string,
  moveToRecycleBin = true,
) => {
  const photo = await prisma.photo.findUnique({
    where: { id: photoId },
  });

  if (!photo || photo.userId !== userId) {
    throw new Error("Photo not found.");
  }

  if (moveToRecycleBin) {
    // Move to recycle bin (soft delete)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days retention

    await prisma.deletedFile.create({
      data: {
        id: photo.id,
        originalName: photo.originalName,
        mimeType: photo.mimeType,
        size: photo.size,
        storagePath: photo.storagePath,
        iv: photo.iv,
        authTag: photo.authTag,
        expiresAt,
        userId,
      },
    });

    await prisma.photo.delete({ where: { id: photoId } });
  } else {
    // Permanent delete
    await fs.rm(photo.storagePath, { force: true });
    await prisma.photo.delete({ where: { id: photoId } });
  }
};

export const listDeletedFiles = async (userId: number) => {
  const deleted = await prisma.deletedFile.findMany({
    where: {
      userId,
      expiresAt: { gt: new Date() },
    },
    orderBy: { deletedAt: "desc" },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      size: true,
      deletedAt: true,
      expiresAt: true,
    },
  });

  return deleted;
};

export const restoreFile = async (
  userId: number,
  fileId: string,
  encryptionKey: Buffer,
) => {
  const deleted = await prisma.deletedFile.findUnique({
    where: { id: fileId },
  });

  if (!deleted || deleted.userId !== userId) {
    throw new Error("File not found in recycle bin.");
  }

  if (deleted.expiresAt < new Date()) {
    throw new Error("File has expired and cannot be restored.");
  }

  // Restore to photos
  await prisma.photo.create({
    data: {
      id: deleted.id,
      originalName: deleted.originalName,
      mimeType: deleted.mimeType,
      size: deleted.size,
      storagePath: deleted.storagePath,
      iv: deleted.iv,
      authTag: deleted.authTag,
      userId,
    },
  });

  await prisma.deletedFile.delete({ where: { id: fileId } });
};

export const getStorageStats = async (userId: number) => {
  const photos = await prisma.photo.findMany({
    where: { userId },
    select: { size: true, mimeType: true, createdAt: true },
  });

  const totalSize = photos.reduce((sum, p) => sum + p.size, 0);
  const fileCount = photos.length;
  
  const byType = photos.reduce((acc, p) => {
    const type = p.mimeType.split("/")[0];
    if (type) {
      acc[type] = (acc[type] || 0) + 1;
    }
    
    return acc;
  }, {} as Record<string, number>);

  return {
    totalSize,
    fileCount,
    byType,
    uploads: photos.length,
  };
};

