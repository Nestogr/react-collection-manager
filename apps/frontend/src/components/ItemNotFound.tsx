import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ROUTES } from "../utils/routes";
import { buttonStyles } from "./buttonStyles";
import { EmptyState } from "./EmptyState";

export function ItemNotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t("items.notFoundTitle")}
      description={t("items.notFoundDescription")}
      action={
        <Link to={ROUTES.collection} className={buttonStyles.primary}>
          {t("collection.back")}
        </Link>
      }
    />
  );
}
