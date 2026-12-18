import { createContext, use } from "react";
import type { AuthUser } from "shared";

export interface AuthContextValue {
  user: AuthUser | null;
  setupRequired: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  setUp: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
