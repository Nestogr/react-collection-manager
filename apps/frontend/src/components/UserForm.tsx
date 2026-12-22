import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, USER_ROLES, USERNAME_MAX_LENGTH } from "shared";
import type { UserInput } from "../services/user.service";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { Field } from "./Field";
import { fieldClass, fieldErrorProps } from "./formStyles";

interface UserFormProps extends EntityFormProps<UserInput> {
  isOwnAccount?: boolean;
}

export function UserForm({
  initialValues,
  isOwnAccount = false,
  onSubmit,
  ...formProps
}: UserFormProps) {
  const { t } = useTranslation();
  const isNew = !initialValues;
  const [role, setRole] = useState(initialValues?.role ?? "user");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const roleId = useId();
  const passwordId = useId();

  function validate() {
    const invalid =
      (isNew || password !== "") &&
      (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH);
    setPasswordError(
      invalid
        ? t("apiErrors.PASSWORD_LENGTH", { min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })
        : null
    );
    return !invalid;
  }

  return (
    <EntityForm
      {...formProps}
      copyKey="users"
      nameLabel={t("auth.username")}
      nameMaxLength={USERNAME_MAX_LENGTH}
      initialName={initialValues?.name}
      namePlaceholder={t("users.namePlaceholder")}
      validate={validate}
      onSubmit={(name) => onSubmit({ name, role, password })}
    >
      <Field id={roleId} label={t("users.role")}>
        <select
          id={roleId}
          value={role}
          disabled={isOwnAccount}
          onChange={(event) =>
            setRole(USER_ROLES.find((option) => option === event.target.value) ?? "user")
          }
          className={fieldClass}
        >
          {USER_ROLES.map((option) => (
            <option key={option} value={option}>
              {t(`users.roles.${option}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field
        id={passwordId}
        label={isNew ? t("auth.password") : t("users.newPassword")}
        optional={!isNew}
        error={passwordError}
      >
        <input
          id={passwordId}
          type="password"
          value={password}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordError(null);
          }}
          {...fieldErrorProps(passwordId, passwordError)}
          className={fieldClass}
        />
        {!isNew && <p className="text-sm text-muted">{t("users.passwordHint")}</p>}
      </Field>
    </EntityForm>
  );
}
