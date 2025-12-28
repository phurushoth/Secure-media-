import { Router } from "express";
import multer from "multer";
import archiver from "archiver";
import {
  deletePhoto,
  listPhotos,
  loadPhoto,
  savePhoto,
  listDeletedFiles,
  restoreFile,
  getStorageStats,
} from "../services/photoService";
import { authMiddleware } from "../middleware/auth";
import { MAX_FILE_SIZE_BYTES } from "../config";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

const photosRouter = Router();

photosRouter.use(authMiddleware);

photosRouter.get("/", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const photos = await listPhotos(req.sessionUser.userId);
    return res.json({ photos });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list photos.";
    return res.status(500).json({ error: message });
  }
});

photosRouter.post(
  "/",
  upload.single("photo"),
  async (req, res) => {
    if (!req.sessionUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    try {
      const photo = await savePhoto(
        req.sessionUser.userId,
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        req.sessionUser.encryptionKey,
      );
      return res.status(201).json({ photoId: photo.id });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save file.";
      return res.status(500).json({ error: message });
    }
  },
);

photosRouter.get("/:id/download", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const { photo, data } = await loadPhoto(
      req.sessionUser.userId,
      req.params.id,
      req.sessionUser.encryptionKey,
    );
    res.setHeader("Content-Type", photo.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(photo.originalName)}"`,
    );
    return res.send(data);
  } catch (error) {
    const message =
        error instanceof Error ? error.message : "Failed to download file.";
    return res.status(404).json({ error: message });
  }
});

photosRouter.get("/download-all", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const photos = await listPhotos(req.sessionUser.userId);
    
    if (photos.length === 0) {
      return res.status(400).json({ error: "No files to download." });
    }

    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="secure-media-${Date.now()}.zip"`,
    );

    const archive = archiver("zip", { zlib: { level: 9 } });
    archive.pipe(res);

    for (const photo of photos) {
      try {
        const { photo: fileData, data } = await loadPhoto(
          req.sessionUser.userId,
          photo.id,
          req.sessionUser.encryptionKey,
        );
        archive.append(data, { name: fileData.originalName });
      } catch (error) {
        // Skip files that can't be loaded
        continue;
      }
    }

    await archive.finalize();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create archive.";
    return res.status(500).json({ error: message });
  }
});

photosRouter.delete("/:id", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    await deletePhoto(req.sessionUser.userId, req.params.id, true);
    return res.json({ message: "File moved to recycle bin." });
  } catch (error) {
    const message =
        error instanceof Error ? error.message : "Failed to delete file.";
    return res.status(404).json({ error: message });
  }
});

photosRouter.get("/stats", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const stats = await getStorageStats(req.sessionUser.userId);
    return res.json({ stats });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get stats.";
    return res.status(500).json({ error: message });
  }
});

photosRouter.get("/deleted", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const deleted = await listDeletedFiles(req.sessionUser.userId);
    return res.json({ files: deleted });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list deleted files.";
    return res.status(500).json({ error: message });
  }
});

photosRouter.post("/restore/:id", async (req, res) => {
  if (!req.sessionUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    await restoreFile(
      req.sessionUser.userId,
      req.params.id,
      req.sessionUser.encryptionKey,
    );
    return res.json({ message: "File restored." });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to restore file.";
    return res.status(404).json({ error: message });
  }
});

export default photosRouter;

