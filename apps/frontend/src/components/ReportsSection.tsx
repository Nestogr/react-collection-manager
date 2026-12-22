import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { Report, ReportInput } from "shared";
import type { ListRequests } from "../hooks/useEditableList";
import type { Snapshot } from "../services/collection.service";
import { createReport, deleteReport, getReports, updateReport } from "../services/report.service";
import { EditableList } from "./EditableList";
import { ReportCard } from "./ReportCard";
import { ReportForm } from "./ReportForm";

const REQUESTS: ListRequests<Report, ReportInput> = {
  load: getReports,
  create: createReport,
  update: (report, values) => updateReport(report.id, values),
  remove: deleteReport,
  isUnchanged: () => false,
};

export function ReportsSection({ data }: { data: Snapshot }) {
  const { t } = useTranslation();
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mb-10">
      <EditableList
        options={{
          ...REQUESTS,
          loadErrorMessage: t("reports.loadError"),
          deleteErrorMessage: t("reports.deleteError"),
        }}
        copy={{
          newLabel: t("reports.new"),
          loading: t("reports.loading"),
          emptyTitle: t("reports.emptyTitle"),
          emptyDescription: t("reports.emptyDescription"),
          emptyAction: t("reports.emptyAction"),
        }}
        renderHeader={(newButton) => (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id={headingId} className="text-lg font-semibold text-ink">
              {t("reports.title")}
            </h2>
            {newButton}
          </div>
        )}
        createHeading="h3"
        listClassName="grid items-start gap-4 sm:grid-cols-2"
        renderCreateForm={(handlers) => (
          <ReportForm {...handlers} data={data} submitLabel={t("reports.add")} />
        )}
        renderRow={(report, state) => <ReportCard report={report} data={data} state={state} />}
      />
    </section>
  );
}
