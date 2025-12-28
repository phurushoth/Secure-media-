export interface AuthenticatedUser {
  id: number;
  username: string;
}

export interface PhotoSummary {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  expiresIn: number;
  user: AuthenticatedUser;
}

