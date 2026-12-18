import { useTranslation } from "react-i18next";
import { AuthForm } from "../components/AuthForm";
import { useAuth } from "../context/authContext";

export function SetupPage() {
  const { t } = useTranslation();
  const { setUp } = useAuth();
  return (
    <AuthForm
      title={t("auth.setupTitle")}
      description={t("auth.setupDescription")}
      submitLabel={t("auth.createAdmin")}
      savingLabel={t("auth.creating")}
      confirmPassword
      onSubmit={setUp}
    />
  );
}
