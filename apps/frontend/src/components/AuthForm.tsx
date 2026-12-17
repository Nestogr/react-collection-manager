import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { PASSWORD_MAX_LENGTH, USERNAME_MAX_LENGTH } from "shared";
import { Brand } from "../layouts/Brand";
import { getApiErrorMessage } from "../services/apiClient";
import { buttonStyles } from "./buttonStyles";
import { Field } from "./Field";
import { errorClass, fieldClass, fieldErrorProps } from "./formStyles";

interface AuthFormProps {
  title: string;
  description: string;
  submitLabel: string;
  savingLabel: string;
  confirmPassword?: boolean;
  onSubmit: (username: string, password: string) => Promise<void>;
}

export function AuthForm({
  title,
  description,
  submitLabel,
  savingLabel,
  confirmPassword = false,
  onSubmit,
}: AuthFormProps) {
  const { t } = useTranslation();
  const usernameId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
    confirm?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function validate() {
    const errors: typeof fieldErrors = {};
    if (!username.trim()) errors.username = t("auth.usernameRequired");
    if (!password) errors.password = t("auth.passwordRequired");
    else if (confirmPassword && password !== confirmation)
      errors.confirm = t("auth.passwordsDiffer");
    setFieldErrors(errors);
    if (errors.username) usernameRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
    else if (errors.confirm) confirmRef.current?.focus();
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSaving || !validate()) return;
    setIsSaving(true);
    setFormError(null);
    try {
      await onSubmit(username.trim(), password);
    } catch (error) {
      setFormError(getApiErrorMessage(error, t("auth.error")));
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <Brand />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-1.5 text-muted">{description}</p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field id={usernameId} label={t("auth.username")} error={fieldErrors.username}>
          <input
            ref={usernameRef}
            id={usernameId}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoFocus
            maxLength={USERNAME_MAX_LENGTH}
            className={fieldClass}
            {...fieldErrorProps(usernameId, fieldErrors.username)}
          />
        </Field>
        <Field id={passwordId} label={t("auth.password")} error={fieldErrors.password}>
          <input
            ref={passwordRef}
            id={passwordId}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={confirmPassword ? "new-password" : "current-password"}
            maxLength={PASSWORD_MAX_LENGTH}
            className={fieldClass}
            {...fieldErrorProps(passwordId, fieldErrors.password)}
          />
        </Field>
        {confirmPassword && (
          <Field id={confirmId} label={t("auth.confirmPassword")} error={fieldErrors.confirm}>
            <input
              ref={confirmRef}
              id={confirmId}
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              className={fieldClass}
              {...fieldErrorProps(confirmId, fieldErrors.confirm)}
            />
          </Field>
        )}
        {formError && (
          <p role="alert" className={errorClass}>
            {formError}
          </p>
        )}
        <button type="submit" disabled={isSaving} className={buttonStyles.primary}>
          {isSaving ? savingLabel : submitLabel}
        </button>
      </form>
    </div>
  );
}
