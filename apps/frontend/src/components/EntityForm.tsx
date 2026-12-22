import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { getApiErrorCode, getApiErrorMessage } from "../services/apiClient";
import type { FormHandlers } from "../hooks/useEditableList";
import { buttonStyles } from "./buttonStyles";
import { Field } from "./Field";
import { errorClass, fieldClass, fieldErrorProps } from "./formStyles";

export interface EntityFormProps<V> extends FormHandlers<V> {
  initialValues?: V;
  submitLabel: string;
}

export type EntityCopyKey = "categories" | "attributes" | "items" | "users" | "reports";

interface EntityFormBaseProps {
  copyKey: EntityCopyKey;
  nameLabel?: string;
  initialName: string | undefined;
  namePlaceholder: string;
  submitLabel: string;
  isSaving: boolean;
  isNameTaken?: ((name: string) => boolean) | undefined;
  nameMaxLength?: number;
  validate?: () => boolean;
  onSubmit: (name: string) => Promise<void>;
  extraSubmit?: { label: string; onSubmit: (name: string) => Promise<void> } | undefined;
  onCancel: () => void;
  children: ReactNode;
}

const NAME_MAX_LENGTH = 100;

export function EntityForm({
  copyKey,
  nameLabel,
  initialName,
  namePlaceholder,
  submitLabel,
  isSaving,
  isNameTaken,
  nameMaxLength = NAME_MAX_LENGTH,
  validate,
  onSubmit,
  extraSubmit,
  onCancel,
  children,
}: EntityFormBaseProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  function rejectName(message: string) {
    setNameError(message);
    nameRef.current?.focus();
  }

  async function submitWith(submit: (name: string) => Promise<void>) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      rejectName(t(`${copyKey}.nameRequired`));
      return;
    }
    if (isNameTaken?.(trimmedName)) {
      rejectName(t(`${copyKey}.nameTaken`, { name: trimmedName }));
      return;
    }
    if (validate && !validate()) {
      return;
    }

    setSubmitError(null);
    try {
      await submit(trimmedName);
    } catch (error) {
      const message = getApiErrorMessage(error, t(`${copyKey}.saveError`));
      if (getApiErrorCode(error)?.endsWith("_NAME_TAKEN")) rejectName(message);
      else setSubmitError(message);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitWith(onSubmit);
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
      <Field id={nameId} label={nameLabel ?? t("common.name")} error={nameError}>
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
          {isSaving ? t("common.saving") : submitLabel}
        </button>
        {extraSubmit && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void submitWith(extraSubmit.onSubmit)}
            className={buttonStyles.secondary}
          >
            {extraSubmit.label}
          </button>
        )}
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className={buttonStyles.secondary}
        >
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}
