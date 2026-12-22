import type { ManagedUser, UserRole } from "shared";
import { apiClient } from "./apiClient";

export interface UserEntry extends ManagedUser {
  name: string;
}

export interface UserInput {
  name: string;
  role: UserRole;
  password: string;
}

function toEntry(user: ManagedUser): UserEntry {
  return { ...user, name: user.username };
}

function toBody({ name, role, password }: UserInput) {
  return { username: name, role, ...(password ? { password } : {}) };
}

export async function getUsers(): Promise<UserEntry[]> {
  const response = await apiClient.get<ManagedUser[]>("/users");
  return response.data.map(toEntry);
}

export async function createUser(input: UserInput): Promise<UserEntry> {
  const response = await apiClient.post<ManagedUser>("/users", toBody(input));
  return toEntry(response.data);
}

export async function updateUser(id: number, input: UserInput): Promise<UserEntry> {
  const response = await apiClient.put<ManagedUser>(`/users/${id}`, toBody(input));
  return toEntry(response.data);
}

export async function deleteUser(id: number): Promise<void> {
  await apiClient.delete(`/users/${id}`);
}
