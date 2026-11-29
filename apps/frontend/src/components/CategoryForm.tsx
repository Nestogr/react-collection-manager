import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { getApiErrorMessage } from "../services/apiClient";
import { buttonStyles } from "./buttonStyles";

export interface CategoryFormValues {
  name: string;
  description: string | null;
}

interface CategoryFormProps {
  initialValues?: CategoryFormValues;
  submitLabel: string;
  isNameTaken: (name: string) => boolean;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  onCancel: () => void;
}

const NAME_MAX_LENGTH = 100;

const fieldClass =
  "w-full rounded-md border border-rule bg-white px-3 py-2 text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30";

export function CategoryForm({
  initialValues,
  submitLabel,
  isNameTaken,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const nameId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  function rejectName(message: string) {
    setError(message);
    nameRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      rejectName("Give the category a name.");
      return;
    }
    if (isNameTaken(trimmedName)) {
      rejectName(`There's already a category called "${trimmedName}". Choose another name.`);
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({ name: trimmedName, description: description.trim() || null });
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, "The category wasn't saved. Try again."));
    } finally {
      setIsSaving(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      onCancel();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm font-medium text-ink">
          Name
        </label>
        <input
          ref={nameRef}
          id={nameId}
          autoFocus
          value={name}
          maxLength={NAME_MAX_LENGTH}
          placeholder="Vinyl records"
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={descriptionId} className="text-sm font-medium text-ink">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={descriptionId}
          rows={2}
          value={description}
          placeholder="What belongs in this category?"
          onChange={(event) => setDescription(event.target.value)}
          className={`${fieldClass} resize-y`}
        />
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isSaving} className={buttonStyles.primary}>
          {isSaving ? "Saving…" : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className={buttonStyles.secondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}
