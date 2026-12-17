import { LibraryBig } from "lucide-react";
import { useTranslation } from "react-i18next";

export function Brand() {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-white">
        <LibraryBig size={18} aria-hidden="true" />
      </span>
      <span className="font-semibold tracking-tight text-ink">{t("layout.appName")}</span>
    </span>
  );
}
