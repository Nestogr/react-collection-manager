import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface FavoriteButtonProps {
  name: string;
  favorite: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}

export function FavoriteButton({
  name,
  favorite,
  disabled = false,
  onToggle,
  className = "",
}: FavoriteButtonProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={favorite}
      aria-label={t(favorite ? "favorites.remove" : "favorites.add", { name })}
      onClick={onToggle}
      className={`${buttonStyles.icon} ${className}`}
    >
      <Star
        size={18}
        aria-hidden="true"
        className={favorite ? "fill-amber-400 text-amber-500" : undefined}
      />
    </button>
  );
}
