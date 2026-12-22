import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { Report } from "shared";
import type { Snapshot } from "../services/collection.service";
import { isReportBroken } from "../utils/reports";
import { ROUTES } from "../utils/routes";
import { focusRing } from "./buttonStyles";
import { ReportValue } from "./ReportValue";

interface HomeReportsProps {
  reports: Report[];
  data: Snapshot;
}

export function HomeReports({ reports, data }: HomeReportsProps) {
  const { t } = useTranslation();
  // Memoized: every report walks all the items, and the collection re-renders on each keystroke.
  // Broken ones are left to the statistics page, where they can be fixed.
  const tiles = useMemo(
    () =>
      reports
        .filter(
          (report) => report.showOnHome && !isReportBroken(report, data.categories, data.attributes)
        )
        .map((report) => (
          <li key={report.id} className="rounded-lg border border-rule bg-white p-4">
            <h2 className="text-base font-semibold break-words">
              <Link
                to={ROUTES.stats}
                className={`rounded-sm text-accent hover:underline ${focusRing}`}
              >
                {report.name}
              </Link>
            </h2>
            <ReportValue report={report} data={data} hideCoverage />
          </li>
        )),
    [reports, data]
  );
  if (tiles.length === 0) return null;

  return (
    <ul
      aria-label={t("reports.title")}
      className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {tiles}
    </ul>
  );
}
