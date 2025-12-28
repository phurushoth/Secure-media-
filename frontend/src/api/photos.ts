import { request, requestBlob } from "./client";
import type { PhotoSummary } from "../types";

export const listPhotos = (token: string) =>
  request<{ photos: PhotoSummary[] }>("/api/photos", {
    method: "GET",
    token,
  });

export const uploadPhoto = (token: string, file: File) => {
  const formData = new FormData();
  formData.append("photo", file);
  return request<{ photoId: string }>("/api/photos", {
    method: "POST",
    token,
    body: formData,
  });
};

export const deletePhoto = (token: string, photoId: string) =>
  request<{ message: string }>(`/api/photos/${photoId}`, {
    method: "DELETE",
    token,
  });

export const downloadPhoto = (token: string, photoId: string) =>
  requestBlob(`/api/photos/${photoId}/download`, {
    method: "GET",
    token,
  });

export const downloadAll = (token: string) =>
  requestBlob("/api/photos/download-all", {
    method: "GET",
    token,
  });

export const getStorageStats = (token: string) =>
  request<{ stats: { totalSize: number; fileCount: number; byType: Record<string, number> } }>("/api/photos/stats", {
    method: "GET",
    token,
  });

export const getDeletedFiles = (token: string) =>
  request<{ files: Array<{ id: string; originalName: string; mimeType: string; size: number; deletedAt: string; expiresAt: string }> }>("/api/photos/deleted", {
    method: "GET",
    token,
  });

export const restoreFile = (token: string, fileId: string) =>
  request<{ message: string }>(`/api/photos/restore/${fileId}`, {
    method: "POST",
    token,
  });

