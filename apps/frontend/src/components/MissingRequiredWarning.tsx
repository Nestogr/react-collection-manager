import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

interface MissingRequiredWarningProps {
  names: string[];
  short?: boolean;
}

export function MissingRequiredWarning({ names, short = false }: MissingRequiredWarningProps) {
  const { t } = useTranslation();
  if (names.length === 0) return null;
  return (
    <p className="flex items-start gap-1.5 text-sm text-warning">
      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
      {short
        ? t("collection.missingBadge")
        : t("items.missingRequired", { names, count: names.length })}
    </p>
  );
}
