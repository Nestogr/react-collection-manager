import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ROUTES } from "../utils/routes";
import { buttonStyles } from "./buttonStyles";
import { EmptyState } from "./EmptyState";

export function NoCategoriesState() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t("items.noCategoriesTitle")}
      description={t("items.noCategoriesDescription")}
      action={
        <Link to={ROUTES.categories} className={buttonStyles.primary}>
          {t("items.goToCategories")}
        </Link>
      }
    />
  );
}
