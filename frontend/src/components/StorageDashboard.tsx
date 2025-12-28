import React, { useEffect, useState } from "react";
import { getStorageStats } from "../api/photos";

interface StorageDashboardProps {
  token: string;
}

interface Stats {
  totalSize: number;
  fileCount: number;
  byType: Record<string, number>;
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export const StorageDashboard = ({ token }: StorageDashboardProps) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const { stats: data } = await getStorageStats(token);
        setStats(data);
      } catch (error) {
        console.error("Failed to load stats:", error);
      } finally {
        setLoading(false);
      }
    };
    void loadStats();
  }, [token]);

  if (loading) {
    return <div className="card">Loading storage statistics...</div>;
  }

  if (!stats) {
    return <div className="card">Failed to load statistics.</div>;
  }

  const typeLabels: Record<string, string> = {
    image: "Images",
    video: "Videos",
    audio: "Audio",
    application: "Documents",
  };

  return (
    <div className="card">
      <h2>Storage Dashboard</h2>
      <div className="storage-stats">
        <div className="stat-item">
          <div className="stat-label">Total Storage Used</div>
          <div className="stat-value">{formatBytes(stats.totalSize)}</div>
        </div>
        <div className="stat-item">
          <div className="stat-label">Total Files</div>
          <div className="stat-value">{stats.fileCount}</div>
        </div>
      </div>
      <div className="file-types">
        <h3>Files by Type</h3>
        <div className="type-breakdown">
          {Object.entries(stats.byType).map(([type, count]) => (
            <div key={type} className="type-item">
              <span className="type-label">{typeLabels[type] || type}</span>
              <span className="type-count">{count} files</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

