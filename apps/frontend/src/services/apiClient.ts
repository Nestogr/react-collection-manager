import axios from "axios";
import i18n from "../i18n";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

interface ApiErrorBody {
  error?: string;
  code?: string;
  params?: Record<string, string | number>;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorBody>(error)) return fallback;
  if (!error.response) return i18n.t("apiErrors.NETWORK");

  const { code, params, error: message } = error.response.data ?? {};
  const key = `apiErrors.${code}`;
  if (code && i18n.exists(key)) return i18n.t(key, { ...params, count: params?.count });
  return message ?? fallback;
}
