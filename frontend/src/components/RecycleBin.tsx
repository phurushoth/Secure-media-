import React, { useEffect, useState } from "react";
import { getDeletedFiles, restoreFile } from "../api/photos";
import { PinModal } from "./PinModal";

interface RecycleBinProps {
  token: string;
  onVerifyPin: (pin: string) => Promise<boolean>;
  onRefresh: () => void;
}

interface DeletedFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  deletedAt: string;
  expiresAt: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const formatDateTime = (dateString: string): string => {
  return new Date(dateString).toLocaleString();
};

export const RecycleBin = ({ token, onVerifyPin, onRefresh }: RecycleBinProps) => {
  const [files, setFiles] = useState<DeletedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [fileToRestore, setFileToRestore] = useState<string | null>(null);
  const [pinVerified, setPinVerified] = useState(false);

  useEffect(() => {
    const loadFiles = async () => {
      try {
        const { files: data } = await getDeletedFiles(token);
        setFiles(data);
      } catch (error) {
        console.error("Failed to load deleted files:", error);
      } finally {
        setLoading(false);
      }
    };
    void loadFiles();
  }, [token]);

  const handleRestore = (fileId: string) => {
    setFileToRestore(fileId);
    setShowPinModal(true);
  };

  const handlePinVerify = async (pin: string): Promise<boolean> => {
    const isValid = await onVerifyPin(pin);
    if (isValid) {
      setPinVerified(true);
      setShowPinModal(false);
      if (fileToRestore) {
        try {
          await restoreFile(token, fileToRestore);
          setFiles((prev) => prev.filter((f) => f.id !== fileToRestore));
          onRefresh();
        } catch (error) {
          console.error("Failed to restore file:", error);
          return false;
        }
      }
      setFileToRestore(null);
      setPinVerified(false);
      return true;
    }
    return false;
  };

  if (loading) {
    return <div className="card">Loading recycle bin...</div>;
  }

  if (files.length === 0) {
    return <div className="card">Recycle bin is empty.</div>;
  }

  return (
    <>
      <div className="card">
        <h2>Recycle Bin</h2>
        <p className="card-subtitle">Deleted files are kept for 30 days</p>
        <div className="photo-grid">
          {files.map((file) => (
            <article key={file.id} className="photo-card">
              <div className="photo-meta">
                <h3 title={file.originalName}>{file.originalName}</h3>
                <p>
                  {formatBytes(file.size)} • Deleted: {formatDateTime(file.deletedAt)}
                </p>
                <p>Expires: {formatDateTime(file.expiresAt)}</p>
              </div>
              <div className="photo-actions">
                <button
                  type="button"
                  onClick={() => handleRestore(file.id)}
                  className="primary"
                >
                  Restore
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
      {showPinModal && (
        <PinModal
          onVerify={handlePinVerify}
          onCancel={() => {
            setShowPinModal(false);
            setFileToRestore(null);
          }}
          title="Enter PIN to Restore"
          description="A 4-digit PIN is required to restore files from the recycle bin."
        />
      )}
    </>
  );
};

