import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { getApiErrorMessage } from "../services/apiClient";
import type { FormHandlers } from "../hooks/useEditableList";
import { buttonStyles } from "./buttonStyles";
import { Field } from "./Field";
import { errorClass, fieldClass, fieldErrorProps } from "./formStyles";

export interface EntityFormProps<V> extends FormHandlers<V> {
  initialValues?: V;
  submitLabel: string;
}

interface EntityFormBaseProps {
  entityLabel: string;
  initialName: string | undefined;
  namePlaceholder: string;
  submitLabel: string;
  isSaving: boolean;
  isNameTaken: (name: string) => boolean;
  nameMaxLength?: number;
  describeDuplicate?: (name: string) => string;
  validate?: () => boolean;
  onSubmit: (name: string) => Promise<void>;
  onCancel: () => void;
  children: ReactNode;
}

const NAME_MAX_LENGTH = 100;

export function EntityForm({
  entityLabel,
  initialName,
  namePlaceholder,
  submitLabel,
  isSaving,
  isNameTaken,
  nameMaxLength = NAME_MAX_LENGTH,
  describeDuplicate,
  validate,
  onSubmit,
  onCancel,
  children,
}: EntityFormBaseProps) {
  const [name, setName] = useState(initialName ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  function rejectName(message: string) {
    setNameError(message);
    nameRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      rejectName(`Give the ${entityLabel} a name.`);
      return;
    }
    if (isNameTaken(trimmedName)) {
      rejectName(
        describeDuplicate?.(trimmedName) ??
          `Another ${entityLabel} is already called "${trimmedName}". Choose a different name.`
      );
      return;
    }
    if (validate && !validate()) {
      return;
    }

    setSubmitError(null);
    try {
      await onSubmit(trimmedName);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, `The ${entityLabel} wasn't saved. Try again.`));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && !isSaving) {
      onCancel();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      className="flex flex-col gap-5"
    >
      <Field id={nameId} label="Name" error={nameError}>
        <input
          ref={nameRef}
          id={nameId}
          autoFocus
          value={name}
          maxLength={nameMaxLength}
          placeholder={namePlaceholder}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          {...fieldErrorProps(nameId, nameError)}
          className={fieldClass}
        />
      </Field>

      {children}

      {submitError && (
        <p role="alert" className={errorClass}>
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isSaving} className={buttonStyles.primary}>
          {isSaving ? "Saving…" : submitLabel}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className={buttonStyles.secondary}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
