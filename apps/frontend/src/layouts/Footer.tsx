import { useTranslation } from "react-i18next";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-rule py-5 text-sm text-muted">
      {t("layout.copyright", { year: new Date().getFullYear(), appName: t("layout.appName") })}
    </footer>
  );
}
