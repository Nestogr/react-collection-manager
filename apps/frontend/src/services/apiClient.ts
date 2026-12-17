import axios from "axios";
import i18n from "../i18n";

export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

interface ApiErrorBody {
  error?: string;
  code?: string;
  params?: Record<string, string | number>;
}

function hasStatus(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status;
}

export function getApiErrorCode(error: unknown): string | undefined {
  return axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.code : undefined;
}

export async function orNullIfNotFound<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (hasStatus(error, 404)) return null;
    throw error;
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorBody>(error)) return fallback;
  if (!error.response) return i18n.t("apiErrors.NETWORK");

  const { code, params, error: message } = error.response.data ?? {};
  const key = `apiErrors.${code}`;
  if (code && i18n.exists(key)) return i18n.t(key, { ...params, count: params?.count });
  return message ?? fallback;
}
