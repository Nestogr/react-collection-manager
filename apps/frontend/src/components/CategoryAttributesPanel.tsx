import { useState, type Ref } from "react";
import { Link } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import type { Attribute } from "shared";
import { getApiErrorMessage } from "../services/apiClient";
import { getAttributes } from "../services/attribute.service";
import {
  assignCategoryAttribute,
  getCategoryAttributes,
  unassignCategoryAttribute,
  updateCategoryAttribute,
} from "../services/category-attribute.service";
import { getDataType } from "../utils/dataTypes";
import { ROUTES } from "../utils/routes";
import { buttonStyles } from "./buttonStyles";
import { useAsync } from "../hooks/useAsync";
import { RetryAlert } from "./RetryAlert";
import { errorClass, linkClass } from "./formStyles";

interface CategoryAttributesPanelProps {
  id: string;
  categoryId: number;
  categoryName: string;
  panelRef: Ref<HTMLElement>;
  onClose: () => void;
}

interface Assignment {
  required: boolean;
}

interface PanelData {
  attributes: Attribute[];
  assigned: Map<number, Assignment>;
}

const checkboxClass = "size-4 shrink-0 accent-accent disabled:cursor-not-allowed";

async function loadPanelData(categoryId: number): Promise<PanelData> {
  const [attributes, assigned] = await Promise.all([
    getAttributes(),
    getCategoryAttributes(categoryId),
  ]);
  return {
    attributes,
    assigned: new Map(assigned.map((item) => [item.attributeId, { required: item.required }])),
  };
}

export function CategoryAttributesPanel({
  id,
  categoryId,
  categoryName,
  panelRef,
  onClose,
}: CategoryAttributesPanelProps) {
  const { t } = useTranslation();
  const { state: panel, retry } = useAsync(
    String(categoryId),
    () => loadPanelData(categoryId),
    t("categoryAttributes.loadError")
  );
  const [changes, setChanges] = useState<Record<number, Assignment | null>>({});
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  function assignmentOf(attributeId: number): Assignment | undefined {
    if (attributeId in changes) return changes[attributeId] ?? undefined;
    return panel.status === "ready" ? panel.data.assigned.get(attributeId) : undefined;
  }

  function setAssignment(attributeId: number, assignment: Assignment | undefined) {
    setChanges((current) => ({ ...current, [attributeId]: assignment ?? null }));
  }

  async function applyChange(
    attribute: Attribute,
    assignment: Assignment | undefined,
    request: () => Promise<unknown>,
    doneMessage: string
  ) {
    const previous = assignmentOf(attribute.id);
    setAssignment(attribute.id, assignment);
    setPendingIds((ids) => [...ids, attribute.id]);
    setError(null);
    try {
      await request();
      setAnnouncement(doneMessage);
    } catch (requestError) {
      setAssignment(attribute.id, previous);
      setError(
        getApiErrorMessage(
          requestError,
          t("categoryAttributes.updateError", { name: attribute.name })
        )
      );
    } finally {
      setPendingIds((ids) => ids.filter((pendingId) => pendingId !== attribute.id));
    }
  }

  function toggleUsed(attribute: Attribute) {
    if (assignmentOf(attribute.id)) {
      void applyChange(
        attribute,
        undefined,
        () => unassignCategoryAttribute(categoryId, attribute.id),
        t("categoryAttributes.removed", { name: attribute.name, category: categoryName })
      );
    } else {
      void applyChange(
        attribute,
        { required: false },
        () => assignCategoryAttribute(categoryId, attribute.id, false),
        t("categoryAttributes.added", { name: attribute.name, category: categoryName })
      );
    }
  }

  function toggleRequired(attribute: Attribute) {
    const required = !assignmentOf(attribute.id)?.required;
    void applyChange(
      attribute,
      { required },
      () => updateCategoryAttribute(categoryId, attribute.id, required),
      t(required ? "categoryAttributes.nowRequired" : "categoryAttributes.nowOptional", {
        name: attribute.name,
      })
    );
  }

  return (
    <section
      id={id}
      ref={panelRef}
      tabIndex={-1}
      aria-label={t("categories.attributesOf", { name: categoryName })}
      className="mt-4 rounded-md border border-rule bg-slate-50 p-4 focus:outline-none motion-safe:animate-fade-in"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-prose">
          <h3 className="text-sm font-semibold text-ink">{t("categoryAttributes.title")}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {t("categoryAttributes.hint", { category: categoryName })}
          </p>
        </div>
        <button type="button" onClick={onClose} className={buttonStyles.secondary}>
          {t("common.done")}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {panel.status === "loading" && (
        <p className="mt-3 text-sm text-muted">{t("categoryAttributes.loading")}</p>
      )}

      {panel.status === "error" && (
        <div className="mt-3">
          <RetryAlert message={panel.message} onRetry={retry} compact />
        </div>
      )}

      {panel.status === "ready" && panel.data.attributes.length === 0 && (
        <p className="mt-3 text-sm text-muted">
          <Trans
            i18nKey="categoryAttributes.empty"
            components={{ a: <Link to={ROUTES.attributes} className={linkClass} /> }}
          />
        </p>
      )}

      {panel.status === "ready" && panel.data.attributes.length > 0 && (
        <ul className="mt-3 divide-y divide-rule rounded-md border border-rule bg-white">
          {panel.data.attributes.map((attribute) => {
            const assignment = assignmentOf(attribute.id);
            const isPending = pendingIds.includes(attribute.id);
            const dataType = getDataType(attribute.dataType);
            const TypeIcon = dataType.icon;
            return (
              <li
                key={attribute.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5"
              >
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={assignment !== undefined}
                    disabled={isPending}
                    onChange={() => toggleUsed(attribute)}
                    className={checkboxClass}
                  />
                  <span className="min-w-0 break-words text-sm font-medium text-ink">
                    {attribute.name}
                  </span>
                  <span className="flex items-center gap-1 text-sm text-muted">
                    <TypeIcon size={14} aria-hidden="true" />
                    {t(dataType.labelKey)}
                  </span>
                </label>
                {assignment && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={assignment.required}
                      disabled={isPending}
                      onChange={() => toggleRequired(attribute)}
                      className={checkboxClass}
                    />
                    {t("categoryAttributes.required")}
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className={`${errorClass} mt-3`}>
          {error}
        </p>
      )}
    </section>
  );
}
