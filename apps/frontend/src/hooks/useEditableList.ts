import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { getApiErrorMessage } from "../services/apiClient";
import { prefersReducedMotion } from "../utils/motion";
import {
  getRowMode,
  IDLE,
  sortByName,
  type ListMode,
  type ListView,
  type RowMode,
} from "../utils/listState";

export interface Entry {
  id: number;
  name: string;
}

export interface ListRequests<T extends Entry, V> {
  load: () => Promise<T[]>;
  create: (values: V) => Promise<T>;
  update: (entry: T, values: V) => Promise<T>;
  remove: (id: number) => Promise<void>;
  isUnchanged: (entry: T, values: V) => boolean;
}

export interface EditableListOptions<T extends Entry, V> extends ListRequests<T, V> {
  loadErrorMessage: string;
  deleteErrorMessage: string;
}

export type NameCheck<T extends Entry = Entry> = (
  name: string,
  isComparable?: (entry: T) => boolean
) => boolean;

export interface FormHandlers<V, T extends Entry = Entry> {
  isSaving: boolean;
  isNameTaken: NameCheck<T>;
  onSubmit: (values: V) => Promise<void>;
  onCancel: () => void;
}

export interface RowState<V, T extends Entry = Entry> {
  mode: RowMode;
  deleteError: string | null;
  isBusy: boolean;
  isRemoving: boolean;
  highlightToken: number | null;
  isNameTaken: NameCheck<T>;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancel: () => void;
  onSave: (values: V) => Promise<void>;
  onConfirmDelete: () => Promise<void>;
  onRemoved: () => void;
}

type LoadState = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

export function useEditableList<T extends Entry, V>(options: EditableListOptions<T, V>) {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<T[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [mode, setMode] = useState<ListMode>(IDLE);
  const [isBusy, setIsBusy] = useState(false);
  const [createFormKey, setCreateFormKey] = useState(0);
  const [removingIds, setRemovingIds] = useState<number[]>([]);
  const [highlight, setHighlight] = useState<{ id: number; token: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const newButtonRef = useRef<HTMLButtonElement>(null);

  const loadEntries = useEffectEvent(() => options.load());
  const getLoadErrorMessage = useEffectEvent((error: unknown) =>
    getApiErrorMessage(error, options.loadErrorMessage)
  );

  useEffect(() => {
    let ignore = false;
    loadEntries().then(
      (data) => {
        if (ignore) return;
        setEntries(data);
        setLoadState({ status: "ready" });
      },
      (error: unknown) => {
        if (!ignore) setLoadState({ status: "error", message: getLoadErrorMessage(error) });
      }
    );
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoadState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }

  function highlightRow(id: number) {
    setHighlight((current) => ({ id, token: (current?.token ?? 0) + 1 }));
  }

  function isNameTaken(name: string, isComparable?: (entry: T) => boolean, exceptId?: number) {
    const normalized = name.toLowerCase();
    return entries.some(
      (entry) =>
        entry.id !== exceptId &&
        (isComparable?.(entry) ?? true) &&
        entry.name.toLowerCase() === normalized
    );
  }

  async function runBusy<R>(request: () => Promise<R>): Promise<R> {
    setIsBusy(true);
    try {
      return await request();
    } finally {
      setIsBusy(false);
    }
  }

  function openCreate() {
    setCreateFormKey((key) => key + 1);
    setMode({ type: "creating" });
  }

  function cancelCreate() {
    flushSync(() => setMode(IDLE));
    newButtonRef.current?.focus();
  }

  async function handleCreate(values: V) {
    const created = await runBusy(() => options.create(values));
    flushSync(() => {
      setEntries((current) => sortByName([...current, created]));
      setMode(IDLE);
      highlightRow(created.id);
      setAnnouncement(t("common.added", { name: created.name }));
    });
    newButtonRef.current?.focus({ preventScroll: true });
  }

  async function handleUpdate(entry: T, values: V) {
    if (options.isUnchanged(entry, values)) {
      flushSync(() => setMode(IDLE));
      return;
    }

    const updated = await runBusy(() => options.update(entry, values));
    flushSync(() => {
      setEntries((current) =>
        sortByName(current.map((item) => (item.id === entry.id ? updated : item)))
      );
      setMode(IDLE);
      highlightRow(entry.id);
      setAnnouncement(t("common.saved", { name: updated.name }));
    });
  }

  function removeEntry(id: number) {
    setEntries((current) => current.filter((item) => item.id !== id));
    setRemovingIds((ids) => ids.filter((removingId) => removingId !== id));
  }

  async function handleDelete(entry: T) {
    try {
      await runBusy(() => options.remove(entry.id));
    } catch (error) {
      setMode({
        type: "confirmingDelete",
        id: entry.id,
        error: getApiErrorMessage(error, options.deleteErrorMessage),
      });
      return;
    }

    flushSync(() => {
      setMode(IDLE);
      setAnnouncement(t("common.deleted", { name: entry.name }));
      if (prefersReducedMotion()) {
        removeEntry(entry.id);
      } else {
        setRemovingIds((ids) => [...ids, entry.id]);
      }
    });
    newButtonRef.current?.focus();
  }

  function handleRemoved(id: number) {
    const wasLast = entries.length === 1;
    flushSync(() => removeEntry(id));
    if (wasLast) newButtonRef.current?.focus();
  }

  function getRowState(entry: T): RowState<V, T> {
    return {
      mode: getRowMode(mode, entry.id),
      deleteError: mode.type === "confirmingDelete" && mode.id === entry.id ? mode.error : null,
      isBusy,
      isRemoving: removingIds.includes(entry.id),
      highlightToken: highlight?.id === entry.id ? highlight.token : null,
      isNameTaken: (name, isComparable) => isNameTaken(name, isComparable, entry.id),
      onEdit: () => setMode({ type: "editing", id: entry.id }),
      onRequestDelete: () => setMode({ type: "confirmingDelete", id: entry.id, error: null }),
      onCancel: () => setMode(IDLE),
      onSave: (values) => handleUpdate(entry, values),
      onConfirmDelete: () => handleDelete(entry),
      onRemoved: () => handleRemoved(entry.id),
    };
  }

  let view: ListView;
  if (loadState.status === "loading") view = { type: "loading" };
  else if (loadState.status === "error") view = { type: "error", message: loadState.message };
  else view = entries.length === 0 ? { type: "empty" } : { type: "list" };

  return {
    entries,
    view,
    retryLoad,
    isBusy,
    isCreating: mode.type === "creating",
    createFormKey,
    createForm: {
      isSaving: isBusy,
      isNameTaken: (name: string, isComparable?: (entry: T) => boolean) =>
        isNameTaken(name, isComparable),
      onSubmit: handleCreate,
      onCancel: cancelCreate,
    } satisfies FormHandlers<V, T>,
    announcement,
    newButtonRef,
    openCreate,
    getRowState,
  };
}
