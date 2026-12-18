import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AuthStatus, AuthUser } from "shared";
import { LoadingMessage } from "../components/LoadingMessage";
import { RetryAlert } from "../components/RetryAlert";
import { useAsync } from "../hooks/useAsync";
import { apiClient, getApiErrorCode } from "../services/apiClient";
import { getAuthStatus, login, logout, setupAdmin } from "../services/auth.service";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { state, retry } = useAsync("auth", getAuthStatus, t("auth.loadError"));
  const [changed, setChanged] = useState<AuthStatus | null>(null);

  function setUser(user: AuthUser | null) {
    setChanged({ user, setupRequired: false });
  }

  useEffect(() => {
    const id = apiClient.interceptors.response.use(undefined, (error: unknown) => {
      if (getApiErrorCode(error) === "UNAUTHENTICATED") setUser(null);
      return Promise.reject(error);
    });
    return () => apiClient.interceptors.response.eject(id);
  }, []);

  const status = changed ?? (state.status === "ready" ? state.data : null);

  if (!status) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        {state.status === "error" ? (
          <RetryAlert message={state.message} onRetry={retry} />
        ) : (
          <LoadingMessage message={t("auth.loading")} />
        )}
      </div>
    );
  }

  return (
    <AuthContext
      value={{
        ...status,
        signIn: async (username, password) => setUser(await login(username, password)),
        setUp: async (username, password) => setUser(await setupAdmin(username, password)),
        signOut: async () => {
          await logout();
          setUser(null);
        },
      }}
    >
      {children}
    </AuthContext>
  );
}
