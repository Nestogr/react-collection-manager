import { useTranslation } from "react-i18next";
import { AuthForm } from "../components/AuthForm";
import { useAuth } from "../context/authContext";

export function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  return (
    <AuthForm
      title={t("auth.loginTitle")}
      description={t("auth.loginDescription")}
      submitLabel={t("auth.signIn")}
      savingLabel={t("auth.signingIn")}
      onSubmit={signIn}
    />
  );
}
