import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchSecurityQuestions,
  login,
  logout as apiLogout,
  register,
  resetPassword,
  resetPasswordWithEmail,
} from "./api/auth";
import {
  deletePhoto,
  downloadAll,
  downloadPhoto,
  listPhotos,
  uploadPhoto,
} from "./api/photos";
import type { AuthenticatedUser, PhotoSummary } from "./types";
import { ApiError } from "./api/client";
import { SearchBar } from "./components/SearchBar";
import { ThemeToggle } from "./components/ThemeToggle";
import { PinModal } from "./components/PinModal";
import { StorageDashboard } from "./components/StorageDashboard";
import { RecycleBin } from "./components/RecycleBin";

type AuthView = "login" | "register" | "reset";
type MainView = "gallery" | "dashboard" | "recycle";

interface AlertState {
  type: "success" | "error" | "info";
  message: string;
}

const TOKEN_KEY = "secure_media_token";
const USER_KEY = "secure_media_user";

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / 1024 ** i;
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${sizes[i]}`;
};

const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

interface LoginFormProps {
  onSubmit: (username: string, password: string) => Promise<void>;
  loading: boolean;
  switchView: (view: AuthView) => void;
}

const LoginForm = ({ onSubmit, loading, switchView }: LoginFormProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(username.trim(), password);
  };

  return (
    <div className="card">
      <h2>Welcome Back</h2>
      <p className="card-subtitle">Unlock your private photo vault.</p>
      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          <span>Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Your username"
            required
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            required
          />
        </label>
        <button type="submit" className="primary" disabled={loading}>
          {loading ? "Signing in..." : "Enter Vault"}
        </button>
      </form>
      <div className="card-footer">
        <button
          type="button"
          className="link"
          onClick={() => switchView("register")}
          disabled={loading}
        >
          Need an account? Create one here.
        </button>
        <button
          type="button"
          className="link"
          onClick={() => switchView("reset")}
          disabled={loading}
        >
          Forgot password?
        </button>
      </div>
    </div>
  );
};

interface RegisterFormProps {
  onSubmit: (
    username: string,
    password: string,
    questions: Array<{ question: string; answer: string }>,
    email?: string,
  ) => Promise<void>;
  loading: boolean;
  switchView: (view: AuthView) => void;
}

const DEFAULT_QUESTIONS = [
  "What was the name of your first pet?",
  "Where were you on your favorite vacation?",
  "What is a nickname only your family uses?",
  "What was your childhood dream job?",
  "What is the title of a book that changed you?",
];

const RegisterForm = ({ onSubmit, loading, switchView }: RegisterFormProps) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [questions, setQuestions] = useState(
    DEFAULT_QUESTIONS.map((question) => ({ question, answer: "" })),
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleQuestionChange = (
    index: number,
    field: "question" | "answer",
    value: string,
  ) => {
    setQuestions((prev) =>
      prev.map((qa, qaIndex) =>
        qaIndex === index ? { ...qa, [field]: value } : qa,
      ),
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    setFormError(null);
    await onSubmit(username.trim(), password, questions, email.trim() || undefined);
  };

  return (
    <div className="card">
      <h2>Create Your Account</h2>
      <p className="card-subtitle">
        Secure everything with a strong password and five personal questions.
      </p>
      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          <span>Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Choose a username"
            required
          />
        </label>
        <label>
          <span>Email (Optional - for password recovery)</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="your@email.com"
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Create a strong password"
            required
            minLength={10}
          />
        </label>
        <label>
          <span>Confirm password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter password"
            required
            minLength={10}
          />
        </label>
        <div className="questions-group">
          <span>Security questions</span>
          <p className="hint">
            Provide five unique questions and answers. Keep them memorable and
            private—these unlock your vault if you ever forget your password.
          </p>
          {questions.map((qa, index) => (
            <div className="question-row" key={index}>
              <input
                type="text"
                value={qa.question}
                onChange={(event) =>
                  handleQuestionChange(index, "question", event.target.value)
                }
                placeholder={`Question ${index + 1}`}
                required
              />
              <input
                type="text"
                value={qa.answer}
                onChange={(event) =>
                  handleQuestionChange(index, "answer", event.target.value)
                }
                placeholder="Answer"
                required
              />
            </div>
          ))}
        </div>
        <button type="submit" className="primary" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
        </button>
        {formError ? <p className="form-error">{formError}</p> : null}
      </form>
      <div className="card-footer">
        <button
          type="button"
          className="link"
          onClick={() => switchView("login")}
          disabled={loading}
        >
          Already registered? Access your vault.
        </button>
      </div>
    </div>
  );
};

interface ResetPasswordFormProps {
  onLoadQuestions: (username: string) => Promise<string[]>;
  onSubmit: (
    username: string,
    answers: string[],
    newPassword: string,
  ) => Promise<void>;
  onEmailReset: (email: string, newPassword: string) => Promise<void>;
  loading: boolean;
  loadingQuestions: boolean;
  switchView: (view: AuthView) => void;
}

const ResetPasswordForm = ({
  onLoadQuestions,
  onSubmit,
  onEmailReset,
  loading,
  loadingQuestions,
  switchView,
}: ResetPasswordFormProps) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [recoveryMethod, setRecoveryMethod] = useState<"questions" | "email">("questions");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleLoadQuestions = async () => {
    if (!username.trim()) {
      setFormError("Enter your username to load questions.");
      return;
    }
    setFormError(null);
    try {
      const loaded = await onLoadQuestions(username.trim());
      setQuestions(loaded);
      setAnswers(Array(loaded.length).fill(""));
    } catch {
      // handled upstream
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    
    if (recoveryMethod === "email") {
      if (!email.trim()) {
        setFormError("Enter your email address.");
        return;
      }
      await onEmailReset(email.trim(), newPassword);
    } else {
      if (questions.length !== 5) {
        setFormError("Load your security questions first.");
        return;
      }
      if (answers.some((answer) => !answer.trim())) {
        setFormError("Answer every security question.");
        return;
      }
      await onSubmit(username.trim(), answers, newPassword);
    }
  };

  return (
    <div className="card">
      <h2>Recover Access</h2>
      <p className="card-subtitle">
        Choose recovery method: Security questions or email.
      </p>
      <div className="recovery-method-toggle">
        <button
          type="button"
          className={recoveryMethod === "questions" ? "primary" : "secondary"}
          onClick={() => setRecoveryMethod("questions")}
        >
          Security Questions
        </button>
        <button
          type="button"
          className={recoveryMethod === "email" ? "primary" : "secondary"}
          onClick={() => setRecoveryMethod("email")}
        >
          Email Recovery
        </button>
      </div>
      <form onSubmit={handleSubmit} className="form-grid">
        {recoveryMethod === "questions" ? (
          <>
            <label>
              <span>Username</span>
              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Your vault username"
                required
              />
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() => void handleLoadQuestions()}
              disabled={loadingQuestions || loading}
            >
              {loadingQuestions ? "Loading questions..." : "Load my questions"}
            </button>
            {questions.length > 0 && (
              <div className="questions-group">
                <span>Answer each question</span>
                {questions.map((question, index) => (
                  <label key={index}>
                    <span>{question}</span>
                    <input
                      type="text"
                      value={answers[index] ?? ""}
                      onChange={(event) =>
                        setAnswers((prev) => {
                          const next = [...prev];
                          next[index] = event.target.value;
                          return next;
                        })
                      }
                      placeholder="Your answer"
                      required
                    />
                  </label>
                ))}
              </div>
            )}
            <label>
              <span>New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Create a new password"
                required
                minLength={10}
                disabled={questions.length !== 5}
              />
            </label>
          </>
        ) : (
          <>
            <label>
              <span>Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="your@email.com"
                required
              />
            </label>
            <label>
              <span>New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Create a new password"
                required
                minLength={10}
              />
            </label>
          </>
        )}
        <button type="submit" className="primary" disabled={loading}>
          {loading ? "Resetting..." : "Reset password"}
        </button>
        {formError ? <p className="form-error">{formError}</p> : null}
      </form>
      <div className="card-footer">
        <button
          type="button"
          className="link"
          onClick={() => switchView("login")}
          disabled={loading || loadingQuestions}
        >
          Return to login
        </button>
      </div>
    </div>
  );
};


interface GalleryProps {
  photos: PhotoSummary[];
  filteredPhotos: PhotoSummary[];
  searchQuery: string;
  selectedFiles: Set<string>;
  onUpload: (file: File) => Promise<void>;
  onDelete: (photo: PhotoSummary) => Promise<void>;
  onPreview: (photo: PhotoSummary) => Promise<void>;
  onDownload: (photo: PhotoSummary) => Promise<void>;
  onDownloadAll: () => Promise<void>;
  onSearch: (query: string) => void;
  onVoiceSearch: (query: string) => void;
  onSelectFile: (id: string) => void;
  onPinRequired: () => void;
  pinVerified: boolean;
  loading: boolean;
  refreshing: boolean;
  user: AuthenticatedUser;
}

const Gallery = ({
  photos,
  filteredPhotos,
  searchQuery,
  selectedFiles,
  onUpload,
  onDelete,
  onPreview,
  onDownload,
  onDownloadAll,
  onSearch,
  onVoiceSearch,
  onSelectFile,
  onPinRequired,
  pinVerified,
  loading,
  refreshing,
  user,
}: GalleryProps) => {
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file?: File) => {
    if (file) {
      await onUpload(file);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    await handleFile(file);
  };

  return (
    <section className="gallery">
      <header className="gallery-header">
        <div>
          <h1>Your Secure Media Library</h1>
          <p>Securely stored. Only {user.username} can access these files.</p>
        </div>
        <div className="header-actions">
          {photos.length > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => void onDownloadAll()}
              disabled={loading}
            >
              Download All
            </button>
          )}
          <span className="count-badge">{filteredPhotos.length} files</span>
        </div>
      </header>
      <SearchBar onSearch={onSearch} onVoiceSearch={onVoiceSearch} />
      <label
        className={`upload-area ${dragActive ? "drag" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragActive(false);
        }}
        onDrop={(event) => void handleDrop(event)}
      >
        <input
          type="file"
          accept="image/*,video/*,audio/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleFile(file);
            event.target.value = "";
          }}
          hidden
        />
        <div className="upload-content">
          <span className="upload-icon">⬆</span>
          <div>
            <strong>Drop files or click to browse</strong>
            <p>Photos, videos, and audio files are encrypted immediately and stored privately.</p>
          </div>
        </div>
      </label>
      <div className="photo-grid">
        {refreshing ? (
          <div className="empty-state">Refreshing your library...</div>
        ) : filteredPhotos.length === 0 ? (
          <div className="empty-state">
            {searchQuery ? "No files match your search." : "No files yet. Upload your first media file."}
          </div>
        ) : (
          filteredPhotos.map((photo) => (
            <article 
              key={photo.id} 
              className={`photo-card ${selectedFiles.has(photo.id) ? "file-selected" : ""}`}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey) {
                  onSelectFile(photo.id);
                }
              }}
            >
              <div className="photo-meta">
                <h3 title={photo.originalName}>{photo.originalName}</h3>
                <p>
                  {formatBytes(photo.size)} • {formatDateTime(photo.createdAt)}
                </p>
              </div>
              <div className="photo-actions">
                <button
                  type="button"
                  onClick={() => {
                    if (!pinVerified) {
                      onPinRequired();
                    } else {
                      void onPreview(photo);
                    }
                  }}
                  disabled={loading}
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => void onDownload(photo)}
                  disabled={loading}
                >
                  Download
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => void onDelete(photo)}
                  disabled={loading}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
};

function App() {
  const [authView, setAuthView] = useState<AuthView>("login");
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem(TOKEN_KEY),
  );
  const [user, setUser] = useState<AuthenticatedUser | null>(() => {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? (JSON.parse(stored) as AuthenticatedUser) : null;
  });
  const [photos, setPhotos] = useState<PhotoSummary[]>([]);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [questionsBusy, setQuestionsBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [refreshingPhotos, setRefreshingPhotos] = useState(false);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredPhotos, setFilteredPhotos] = useState<PhotoSummary[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinVerified, setPinVerified] = useState(false);
  const [sessionTime, setSessionTime] = useState(3600);
  const [mainView, setMainView] = useState<MainView>("gallery");

  const alertTimeout = useRef<number | undefined>(undefined);
  const sessionTimerRef = useRef<number | undefined>(undefined);

  const showAlert = useCallback((state: AlertState) => {
    if (alertTimeout.current) {
      window.clearTimeout(alertTimeout.current);
    }
    setAlert(state);
    alertTimeout.current = window.setTimeout(() => setAlert(null), 5000);
  }, []);

  useEffect(
    () => () => {
      if (alertTimeout.current) {
        window.clearTimeout(alertTimeout.current);
      }
      if (sessionTimerRef.current) {
        window.clearInterval(sessionTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (token && user) {
      const storedTheme = localStorage.getItem("theme") as "dark" | "light" | null;
      if (storedTheme) setTheme(storedTheme);
      
      sessionTimerRef.current = window.setInterval(() => {
        setSessionTime((prev) => {
          if (prev <= 0) {
            void handleLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (sessionTimerRef.current) {
        window.clearInterval(sessionTimerRef.current);
      }
    };
  }, [token, user]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = photos.filter((photo) =>
        photo.originalName.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredPhotos(filtered);
    } else {
      setFilteredPhotos(photos);
    }
  }, [searchQuery, photos]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleVoiceSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleThemeToggle = useCallback((newTheme: string) => {
    setTheme(newTheme as "dark" | "light");
    localStorage.setItem("theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  }, []);

  const handlePinVerify = useCallback(async (pin: string): Promise<boolean> => {
    // TODO: Implement PIN verification API call
    // For now, accept any 4-digit PIN
    if (pin.length === 4) {
      setPinVerified(true);
      setShowPinModal(false);
      return true;
    }
    return false;
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleError = useCallback(
    (error: unknown, fallback: string) => {
      if (error instanceof ApiError) {
        showAlert({ type: "error", message: error.message });
      } else if (error instanceof Error) {
        showAlert({ type: "error", message: error.message });
      } else {
        showAlert({ type: "error", message: fallback });
      }
    },
    [showAlert],
  );

  const loadPhotos = useCallback(
    async (authToken: string) => {
      setRefreshingPhotos(true);
      try {
        const { photos: data } = await listPhotos(authToken);
        setPhotos(data);
      } catch (error) {
        handleError(error, "Unable to load your files.");
      } finally {
        setRefreshingPhotos(false);
      }
    },
    [handleError],
  );

  useEffect(() => {
    if (token) {
      void loadPhotos(token);
    } else {
      setPhotos([]);
    }
  }, [token, loadPhotos]);

  const handleLogin = useCallback(
    async (username: string, password: string) => {
      const sanitizedUsername = username.trim();
      if (!sanitizedUsername) {
        showAlert({ type: "error", message: "Username is required." });
        return;
      }
      setAuthBusy(true);
      try {
        const response = await login(sanitizedUsername, password);
        setToken(response.token);
        setUser(response.user);
        localStorage.setItem(TOKEN_KEY, response.token);
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        showAlert({
          type: "success",
          message: `Welcome, ${response.user.username}!`,
        });
        await loadPhotos(response.token);
      } catch (error) {
        handleError(error, "Login failed.");
      } finally {
        setAuthBusy(false);
      }
    },
    [handleError, loadPhotos, showAlert],
  );

  const handleRegister = useCallback(
    async (
      username: string,
      password: string,
      securityQuestions: Array<{ question: string; answer: string }>,
      email?: string,
    ) => {
      const sanitizedUsername = username.trim();
      const sanitizedQuestions = securityQuestions.map((qa) => ({
        question: qa.question.trim(),
        answer: qa.answer.trim(),
      }));

      if (!sanitizedUsername) {
        showAlert({
          type: "error",
          message: "Username is required.",
        });
        return;
      }

      if (sanitizedQuestions.some((qa) => !qa.question || !qa.answer)) {
        showAlert({
          type: "error",
          message: "Please fill in every security question and answer.",
        });
        return;
      }
      setAuthBusy(true);
      try {
        await register({
          username: sanitizedUsername,
          password,
          email: email?.trim(),
          securityQuestions: sanitizedQuestions,
        });
        showAlert({
          type: "success",
          message: "Vault created! You can log in now.",
        });
        setAuthView("login");
      } catch (error) {
        handleError(error, "Registration failed.");
      } finally {
        setAuthBusy(false);
      }
    },
    [handleError, showAlert],
  );

  const handleLogout = useCallback(async () => {
    if (token) {
      try {
        await apiLogout(token);
      } catch {
        // Ignore logout errors
      }
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    showAlert({ type: "info", message: "You have securely locked your vault." });
    setAuthView("login");
  }, [showAlert, token]);

  const handleLoadQuestions = useCallback(
    async (username: string) => {
      setQuestionsBusy(true);
      try {
        const { questions } = await fetchSecurityQuestions(username);
        if (questions.length !== 5) {
          throw new Error("Security questions are incomplete.");
        }
        showAlert({
          type: "info",
          message: "Questions loaded. Provide your answers to continue.",
        });
        return questions;
      } catch (error) {
        handleError(error, "Unable to load security questions.");
        return [];
      } finally {
        setQuestionsBusy(false);
      }
    },
    [handleError, showAlert],
  );

  const handleEmailReset = useCallback(
    async (email: string, newPassword: string) => {
      setAuthBusy(true);
      try {
        await resetPasswordWithEmail(email, newPassword);
        showAlert({
          type: "success",
          message: "Password reset successfully! You can log in now.",
        });
        setAuthView("login");
      } catch (error) {
        handleError(error, "Password reset failed.");
      } finally {
        setAuthBusy(false);
      }
    },
    [handleError, showAlert],
  );

  const handleResetPassword = useCallback(
    async (username: string, answers: string[], newPassword: string) => {
      const sanitizedUsername = username.trim();
      const sanitizedAnswers = answers.map((answer) => answer.trim());
      if (!sanitizedUsername) {
        showAlert({
          type: "error",
          message: "Username is required.",
        });
        return;
      }
      if (sanitizedAnswers.some((answer) => !answer)) {
        showAlert({
          type: "error",
          message: "Answer every security question.",
        });
        return;
      }
      setAuthBusy(true);
      try {
        await resetPassword(sanitizedUsername, sanitizedAnswers, newPassword);
        showAlert({
          type: "success",
          message: "Password reset. Log in with your new credentials.",
        });
        setAuthView("login");
      } catch (error) {
        handleError(error, "Password reset failed.");
      } finally {
        setAuthBusy(false);
      }
    },
    [handleError, showAlert],
  );

  const handleUpload = useCallback(
    async (file: File) => {
      if (!token) return;
      setPhotoBusy(true);
      try {
        await uploadPhoto(token, file);
        showAlert({
          type: "success",
          message: `${file.name} uploaded safely.`,
        });
        await loadPhotos(token);
      } catch (error) {
        handleError(error, "File upload failed.");
      } finally {
        setPhotoBusy(false);
      }
    },
    [handleError, loadPhotos, showAlert, token],
  );

  const handleDelete = useCallback(
    async (photo: PhotoSummary) => {
      if (!token) return;
      const confirmed = window.confirm(
        `Remove "${photo.originalName}" from your library?`,
      );
      if (!confirmed) {
        return;
      }
      setPhotoBusy(true);
      try {
        await deletePhoto(token, photo.id);
        showAlert({ type: "info", message: "File permanently deleted." });
        await loadPhotos(token);
      } catch (error) {
        handleError(error, "Unable to delete file.");
      } finally {
        setPhotoBusy(false);
      }
    },
    [handleError, loadPhotos, showAlert, token],
  );

  const handleDownloadAll = useCallback(
    async () => {
      if (!token) return;
      setPhotoBusy(true);
      try {
        const blob = await downloadAll(token);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `secure-media-${Date.now()}.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showAlert({ type: "success", message: "All files downloaded." });
      } catch (error) {
        handleError(error, "Unable to download all files.");
      } finally {
        setPhotoBusy(false);
      }
    },
    [handleError, showAlert, token],
  );

  const handleDownload = useCallback(
    async (photo: PhotoSummary) => {
      if (!token) return;
      setPhotoBusy(true);
      try {
        const blob = await downloadPhoto(token, photo.id);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = photo.originalName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch (error) {
        handleError(error, "Download failed.");
      } finally {
        setPhotoBusy(false);
      }
    },
    [handleError, token],
  );

  const handlePreview = useCallback(
    async (photo: PhotoSummary) => {
      if (!token) return;
      setPhotoBusy(true);
      try {
        const blob = await downloadPhoto(token, photo.id);
        const url = URL.createObjectURL(blob);
        setPreview((previous) => {
          if (previous?.url) {
            URL.revokeObjectURL(previous.url);
          }
          return { url, name: photo.originalName };
        });
      } catch (error) {
        handleError(error, "Preview failed.");
      } finally {
        setPhotoBusy(false);
      }
    },
    [handleError, token],
  );

  useEffect(() => {
    return () => {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  const content = useMemo(() => {
    if (!token || !user) {
      switch (authView) {
        case "register":
          return (
            <RegisterForm
              onSubmit={handleRegister}
              loading={authBusy}
              switchView={setAuthView}
            />
          );
        case "reset":
          return (
            <ResetPasswordForm
              onLoadQuestions={handleLoadQuestions}
              onSubmit={handleResetPassword}
              onEmailReset={handleEmailReset}
              loading={authBusy}
              loadingQuestions={questionsBusy}
              switchView={setAuthView}
            />
          );
        default:
          return (
            <LoginForm
              onSubmit={handleLogin}
              loading={authBusy}
              switchView={setAuthView}
            />
          );
      }
    }

    switch (mainView) {
      case "dashboard":
        return token ? <StorageDashboard token={token} /> : null;
      case "recycle":
        return token ? (
          <RecycleBin
            token={token}
            onVerifyPin={handlePinVerify}
            onRefresh={() => token && void loadPhotos(token)}
          />
        ) : null;
      default:
        return (
          <Gallery
            photos={photos}
            filteredPhotos={filteredPhotos}
            searchQuery={searchQuery}
            selectedFiles={selectedFiles}
            onUpload={handleUpload}
            onDelete={handleDelete}
            onPreview={handlePreview}
            onDownload={handleDownload}
            onDownloadAll={handleDownloadAll}
            onSearch={handleSearch}
            onVoiceSearch={handleVoiceSearch}
            onSelectFile={(id) => {
              setSelectedFiles((prev) => {
                const next = new Set(prev);
                if (next.has(id)) {
                  next.delete(id);
                } else {
                  next.add(id);
                }
                return next;
              });
            }}
            onPinRequired={() => setShowPinModal(true)}
            pinVerified={pinVerified}
            loading={photoBusy}
            refreshing={refreshingPhotos}
            user={user}
          />
        );
    }
  }, [
    authBusy,
    authView,
    handleDelete,
    handleDownload,
    handleDownloadAll,
    handleLoadQuestions,
    handleLogin,
    handlePinVerify,
    handlePreview,
    handleRegister,
    handleResetPassword,
    handleUpload,
    loadPhotos,
    mainView,
    photoBusy,
    photos,
    questionsBusy,
    refreshingPhotos,
    searchQuery,
    selectedFiles,
    token,
    user,
  ]);

  return (
    <div className="app">
      <nav className="top-bar">
        <div className="brand">
          <span className="brand-icon">🔒</span>
          <div>
            <strong>Secure Media</strong>
            <small>Private media storage</small>
          </div>
        </div>
        {token && user ? (
          <>
            <div className="nav-tabs">
              <button
                type="button"
                className={mainView === "gallery" ? "active" : ""}
                onClick={() => setMainView("gallery")}
              >
                📁 Gallery
              </button>
              <button
                type="button"
                className={mainView === "dashboard" ? "active" : ""}
                onClick={() => setMainView("dashboard")}
              >
                📊 Dashboard
              </button>
              <button
                type="button"
                className={mainView === "recycle" ? "active" : ""}
                onClick={() => setMainView("recycle")}
              >
                🗑️ Recycle Bin
              </button>
            </div>
            <div className="user-actions">
              <ThemeToggle theme={theme} onToggle={handleThemeToggle} />
              <div className={`session-timer ${sessionTime < 300 ? "danger" : sessionTime < 600 ? "warning" : ""}`}>
                ⏱️ {formatTime(sessionTime)}
              </div>
              <div className="user-profile">
                <span className="user-avatar">{user.username.charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.username}</span>
              </div>
              <button
                type="button"
                className="secondary"
                onClick={() => void handleLogout()}
                disabled={authBusy || photoBusy}
              >
                Logout
              </button>
            </div>
          </>
        ) : null}
      </nav>
      <main className="main-content">
        {alert && (
          <div className={`alert ${alert.type}`}>
            <span>{alert.message}</span>
            <button
              type="button"
              onClick={() => setAlert(null)}
              aria-label="Dismiss alert"
            >
              ✕
            </button>
          </div>
        )}
        {content}
      </main>
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>Secure Media</h4>
            <p>End-to-end encrypted media storage</p>
          </div>
          <div className="footer-section">
            <h4>Security</h4>
            <p>AES-256-GCM Encryption</p>
            <p>Zero-Knowledge Architecture</p>
          </div>
          <div className="footer-section">
            <h4>Credits</h4>
            <p>Built with React & Express</p>
            <p>Powered by Prisma & SQLite</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} Secure Media. All rights reserved.</p>
          <p className="footer-disclaimer">Your files are encrypted and stored securely. We cannot access your data without your password.</p>
        </div>
      </footer>
      {selectedFiles.size > 0 && (
        <div className="bulk-actions">
          <span>{selectedFiles.size} selected</span>
          <div>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                // TODO: Implement bulk download
                showAlert({ type: "info", message: "Bulk download feature coming soon" });
              }}
            >
              Download Selected
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => setSelectedFiles(new Set())}
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}
      {showPinModal && (
        <PinModal
          onVerify={handlePinVerify}
          onCancel={() => setShowPinModal(false)}
        />
      )}
      {preview && (
        <div
          className="preview-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (preview.url) {
              URL.revokeObjectURL(preview.url);
            }
            setPreview(null);
          }}
        >
          <div
            className="preview-content"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h3>{preview.name}</h3>
              <button
                type="button"
                onClick={() => {
                  if (preview.url) {
                    URL.revokeObjectURL(preview.url);
                  }
                  setPreview(null);
                }}
                aria-label="Close preview"
              >
                ✕
              </button>
            </header>
            <img src={preview.url} alt={preview.name} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
