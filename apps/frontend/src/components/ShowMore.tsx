import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface ShowMoreProps {
  shown: number;
  total: number;
  onClick: () => void;
}

export function ShowMore({ shown, total, onClick }: ShowMoreProps) {
  const { t } = useTranslation();
  if (shown >= total) return null;
  return (
    <div className="mt-6 flex justify-center">
      <button type="button" onClick={onClick} className={buttonStyles.secondary}>
        {t("collection.showMore", { shown, total })}
      </button>
    </div>
  );
}
