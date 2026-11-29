import { useTranslation } from "react-i18next";

export const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="flex justify-center items-center h-16 bg-gray-50 text-gray-900 border-t border-gray-400">
      <p>{t("layout.copyright", { year: new Date().getFullYear() })}</p>
    </footer>
  );
};
