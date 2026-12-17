import { useEffect, useEffectEvent, useState } from "react";
import { getApiErrorMessage } from "../services/apiClient";

export type AsyncState<T> =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

type Settled<T> = { key: string; state: AsyncState<T> };

export function useAsync<T>(key: string | null, load: () => Promise<T>, errorMessage: string) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const runLoad = useEffectEvent(load);
  const describeError = useEffectEvent((error: unknown) => getApiErrorMessage(error, errorMessage));
  const requestKey = key === null ? null : `${key}#${attempt}`;

  useEffect(() => {
    if (requestKey === null) return;
    let ignore = false;
    runLoad().then(
      (data) => {
        if (!ignore) setSettled({ key: requestKey, state: { status: "ready", data } });
      },
      (error: unknown) => {
        if (!ignore) {
          setSettled({
            key: requestKey,
            state: { status: "error", message: describeError(error) },
          });
        }
      }
    );
    return () => {
      ignore = true;
    };
  }, [requestKey]);

  const state: AsyncState<T> =
    settled !== null && settled.key === requestKey ? settled.state : { status: "loading" };

  return { state, retry: () => setAttempt((value) => value + 1) };
}
