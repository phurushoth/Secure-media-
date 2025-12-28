import { request } from "./client";
import type { LoginResponse } from "../types";

export interface RegisterPayload {
  username: string;
  password: string;
  email?: string;
  securityQuestions: Array<{ question: string; answer: string }>;
}

export const register = (payload: RegisterPayload) =>
  request<{ message: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const login = (username: string, password: string) =>
  request<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const logout = (token: string) =>
  request<{ message: string }>("/api/auth/logout", {
    method: "POST",
    token,
  });

export const fetchSecurityQuestions = (username: string) =>
  request<{ questions: string[] }>(`/api/auth/questions/${encodeURIComponent(username)}`);

export const resetPassword = (
  username: string,
  answers: string[],
  newPassword: string,
) =>
  request<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ username, answers, newPassword }),
  });

export const resetPasswordWithEmail = (
  email: string,
  newPassword: string,
) =>
  request<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, newPassword }),
  });

