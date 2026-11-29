import axios from "axios";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    if (!error.response) {
      return "Can't reach the server. Check that the backend is running and try again.";
    }
    return error.response.data?.error ?? fallback;
  }
  return fallback;
}
