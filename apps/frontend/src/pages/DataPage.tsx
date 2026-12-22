import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Upload } from "lucide-react";
import { buttonStyles } from "../components/buttonStyles";
import { errorClass } from "../components/formStyles";
import { PageHeader } from "../components/PageHeader";
import { getApiErrorMessage } from "../services/apiClient";
import {
  buildBackup,
  buildCsv,
  downloadFile,
  importBackup,
  parseImportFile,
  type ImportSummary,
} from "../utils/backup";
import { loadSnapshot } from "../services/collection.service";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function DataPage() {
  const { t } = useTranslation();
  const fileId = useId();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function run(work: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    setSummary(null);
    try {
      await work();
    } catch (failure) {
      setError(getApiErrorMessage(failure, t("data.error")));
    } finally {
      setIsBusy(false);
    }
  }

  function exportJson() {
    return run(async () => {
      const backup = await buildBackup(await loadSnapshot());
      downloadFile(
        `collection-${today()}.json`,
        JSON.stringify(backup, null, 2),
        "application/json"
      );
    });
  }

  function exportCsv() {
    return run(async () => {
      const csv = buildCsv(await loadSnapshot(), [
        t("data.csv.name"),
        t("data.csv.category"),
        t("data.csv.description"),
        t("data.csv.favorite"),
        t("data.csv.images"),
      ]);
      downloadFile(`collection-${today()}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
    });
  }

  function importFile(file: File | undefined) {
    if (!file) return;
    return run(async () => {
      const backup = parseImportFile(await file.text());
      if (!backup) {
        setError(t("data.invalidFile"));
        return;
      }
      setSummary(await importBackup(backup));
    });
  }

  return (
    <div className="flex flex-col">
      <PageHeader title={t("data.title")} description={t("data.description")} />

      <div className="flex flex-col gap-8">
        <section aria-labelledby="export-heading" className="flex flex-col gap-3">
          <h2 id="export-heading" className="text-lg font-semibold text-ink">
            {t("data.exportTitle")}
          </h2>
          <p className="max-w-prose text-muted">{t("data.exportDescription")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void exportJson()}
              className={buttonStyles.primary}
            >
              <Download size={16} aria-hidden="true" />
              {t("data.exportJson")}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void exportCsv()}
              className={buttonStyles.secondary}
            >
              <Download size={16} aria-hidden="true" />
              {t("data.exportCsv")}
            </button>
          </div>
        </section>

        <section aria-labelledby="import-heading" className="flex flex-col gap-3">
          <h2 id="import-heading" className="text-lg font-semibold text-ink">
            {t("data.importTitle")}
          </h2>
          <p className="max-w-prose text-muted">{t("data.importDescription")}</p>
          <div>
            <label
              htmlFor={fileId}
              aria-disabled={isBusy}
              className={`${buttonStyles.secondary} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                isBusy ? "pointer-events-none opacity-60" : ""
              }`}
            >
              <Upload size={16} aria-hidden="true" />
              {isBusy ? t("data.working") : t("data.importChoose")}
              <input
                id={fileId}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                disabled={isBusy}
                onChange={(event) => {
                  void importFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
                className="sr-only"
              />
            </label>
          </div>
        </section>

        <div aria-live="polite">
          {error && (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          )}
          {summary && (
            <div className="rounded-md border border-rule bg-slate-50 p-4 text-sm text-ink">
              <p className="font-medium">{t("data.summaryTitle")}</p>
              <ul className="mt-2 list-disc pl-5">
                <li>{t("data.summaryItems", { count: summary.items })}</li>
                <li>{t("data.summaryCategories", { count: summary.categories })}</li>
                <li>{t("data.summaryAttributes", { count: summary.attributes })}</li>
                {summary.reports > 0 && (
                  <li>{t("data.summaryReports", { count: summary.reports })}</li>
                )}
                {summary.skippedReports > 0 && (
                  <li>{t("data.summarySkippedReports", { count: summary.skippedReports })}</li>
                )}
                {summary.skipped > 0 && (
                  <li>{t("data.summarySkipped", { count: summary.skipped })}</li>
                )}
                {summary.failed > 0 && (
                  <li>{t("data.summaryFailed", { count: summary.failed })}</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
