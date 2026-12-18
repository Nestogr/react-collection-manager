import type { AuthStatus, AuthUser } from "shared";
import { apiClient } from "./apiClient";

export async function getAuthStatus(): Promise<AuthStatus> {
  const response = await apiClient.get<AuthStatus>("/auth/status");
  return response.data;
}

export async function setupAdmin(username: string, password: string): Promise<AuthUser> {
  const response = await apiClient.post<AuthUser>("/auth/setup", { username, password });
  return response.data;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const response = await apiClient.post<AuthUser>("/auth/login", { username, password });
  return response.data;
}

export async function logout(): Promise<void> {
  await apiClient.post("/auth/logout");
}
