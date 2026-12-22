import { useTranslation } from "react-i18next";
import type { ReportDefinition } from "shared";
import type { Snapshot } from "../services/collection.service";
import { formatReportValue, runReport } from "../utils/reports";

interface ReportValueProps {
  report: ReportDefinition;
  data: Snapshot;
  hideCoverage?: boolean;
}

export function ReportValue({ report, data, hideCoverage = false }: ReportValueProps) {
  const { t, i18n } = useTranslation();
  const { value, matched, withValue } = runReport(report, data.items, data.attributes);
  // Counting items has no attribute, and so no unit.
  const unit = data.attributes.find(({ id }) => id === report.attributeId)?.unit;
  return (
    <>
      <p className="mt-1 text-3xl font-semibold break-words text-ink">
        {value === null ? "—" : formatReportValue(value, report.measure, i18n.language, unit)}
      </p>
      {!hideCoverage && report.measure !== "count" && (
        <p className="mt-1 text-sm text-muted">
          {t("reports.coverage", { withValue, count: matched })}
        </p>
      )}
    </>
  );
}
