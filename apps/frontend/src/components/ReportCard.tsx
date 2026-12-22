import { useTranslation } from "react-i18next";
import type { Report, ReportInput } from "shared";
import type { RowState } from "../hooks/useEditableList";
import type { Snapshot } from "../services/collection.service";
import { isReportBroken } from "../utils/reports";
import { EditableRow } from "./EditableRow";
import { errorClass } from "./formStyles";
import { ReportForm } from "./ReportForm";
import { ReportValue } from "./ReportValue";

interface ReportCardProps {
  report: Report;
  data: Snapshot;
  state: RowState<ReportInput>;
}

export function ReportCard({ report, data, state }: ReportCardProps) {
  const { t } = useTranslation();
  const isBroken = isReportBroken(report, data.categories, data.attributes);
  const attribute = data.attributes.find(({ id }) => id === report.attributeId);
  const category = data.categories.find(({ id }) => id === report.categoryId);
  const summary = [
    t(`reports.measures.${report.measure}`),
    attribute?.name,
    category?.name,
    report.favoritesOnly && t("reports.favoritesOnly"),
    report.filters.length > 0 && t("reports.filterCount", { count: report.filters.length }),
    report.showOnHome && t("reports.onHome"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <EditableRow
      name={report.name}
      state={state}
      stacked
      className={`rounded-lg border border-rule bg-white ${
        state.mode === "editing" ? "col-span-full" : ""
      }`}
      deleteMessage={t("reports.deleteMessage", { name: report.name })}
      confirmLabel={t("reports.confirmDelete")}
      renderForm={(handlers) => (
        <ReportForm
          {...handlers}
          data={data}
          initialValues={report}
          submitLabel={t("common.saveChanges")}
        />
      )}
    >
      <h3 className="text-sm font-medium break-words text-ink">{report.name}</h3>
      {isBroken ? (
        <p className={`mt-2 ${errorClass}`}>{t("reports.broken")}</p>
      ) : (
        <ReportValue report={report} data={data} />
      )}
      <p className="mt-2 text-xs break-words text-muted">{summary}</p>
    </EditableRow>
  );
}
