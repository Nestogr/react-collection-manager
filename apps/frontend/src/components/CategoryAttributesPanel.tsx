import { useEffect, useState, type Ref } from "react";
import { Link } from "react-router";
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
import { buttonStyles } from "./buttonStyles";
import { errorClass } from "./formStyles";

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

type Assignments = Record<number, Assignment>;

type PanelData =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; attributes: Attribute[] };

const checkboxClass = "size-4 shrink-0 accent-accent disabled:cursor-not-allowed";

export function CategoryAttributesPanel({
  id,
  categoryId,
  categoryName,
  panelRef,
  onClose,
}: CategoryAttributesPanelProps) {
  const [data, setData] = useState<PanelData>({ status: "loading" });
  const [assignments, setAssignments] = useState<Assignments>({});
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    Promise.all([getAttributes(), getCategoryAttributes(categoryId)]).then(
      ([attributes, assigned]) => {
        if (ignore) return;
        setAssignments(
          Object.fromEntries(
            assigned.map((item) => [item.attributeId, { required: item.required }])
          )
        );
        setData({ status: "ready", attributes });
      },
      (loadError: unknown) => {
        if (ignore) return;
        setData({
          status: "error",
          message: getApiErrorMessage(loadError, "The attributes couldn't be loaded."),
        });
      }
    );
    return () => {
      ignore = true;
    };
  }, [categoryId, reloadKey]);

  function retry() {
    setData({ status: "loading" });
    setReloadKey((key) => key + 1);
  }

  function setAssignment(attributeId: number, assignment: Assignment | undefined) {
    setAssignments((current) => {
      const next = { ...current };
      if (assignment) next[attributeId] = assignment;
      else delete next[attributeId];
      return next;
    });
  }

  async function applyChange(
    attribute: Attribute,
    assignment: Assignment | undefined,
    request: () => Promise<unknown>,
    doneMessage: string
  ) {
    const previous = assignments[attribute.id];
    setAssignment(attribute.id, assignment);
    setPendingIds((ids) => [...ids, attribute.id]);
    setError(null);
    try {
      await request();
      setAnnouncement(doneMessage);
    } catch (requestError) {
      setAssignment(attribute.id, previous);
      setError(getApiErrorMessage(requestError, `${attribute.name} wasn't updated. Try again.`));
    } finally {
      setPendingIds((ids) => ids.filter((pendingId) => pendingId !== attribute.id));
    }
  }

  function toggleUsed(attribute: Attribute) {
    if (assignments[attribute.id]) {
      void applyChange(
        attribute,
        undefined,
        () => unassignCategoryAttribute(categoryId, attribute.id),
        `${attribute.name} removed from ${categoryName}.`
      );
    } else {
      void applyChange(
        attribute,
        { required: false },
        () => assignCategoryAttribute(categoryId, attribute.id, false),
        `${attribute.name} added to ${categoryName}.`
      );
    }
  }

  function toggleRequired(attribute: Attribute) {
    const required = !assignments[attribute.id]?.required;
    void applyChange(
      attribute,
      { required },
      () => updateCategoryAttribute(categoryId, attribute.id, required),
      `${attribute.name} is now ${required ? "required" : "optional"}.`
    );
  }

  return (
    <section
      id={id}
      ref={panelRef}
      tabIndex={-1}
      aria-label={`Attributes of ${categoryName}`}
      className="mt-4 rounded-md border border-rule bg-slate-50 p-4 focus:outline-none motion-safe:animate-fade-in"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-prose">
          <h3 className="text-sm font-semibold text-ink">Attributes</h3>
          <p className="mt-0.5 text-sm text-muted">
            Choose what items in {categoryName} record. Changes save right away.
          </p>
        </div>
        <button type="button" onClick={onClose} className={buttonStyles.secondary}>
          Done
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {data.status === "loading" && <p className="mt-3 text-sm text-muted">Loading attributes…</p>}

      {data.status === "error" && (
        <div role="alert" className="mt-3 flex flex-col items-start gap-2">
          <p className="text-sm text-ink">{data.message}</p>
          <button type="button" onClick={retry} className={buttonStyles.secondary}>
            Try again
          </button>
        </div>
      )}

      {data.status === "ready" && data.attributes.length === 0 && (
        <p className="mt-3 text-sm text-muted">
          There are no attributes yet.{" "}
          <Link to="/attributes" className="font-medium text-accent underline underline-offset-2">
            Create one on the Attributes page
          </Link>
          .
        </p>
      )}

      {data.status === "ready" && data.attributes.length > 0 && (
        <ul className="mt-3 divide-y divide-rule rounded-md border border-rule bg-white">
          {data.attributes.map((attribute) => {
            const assignment = assignments[attribute.id];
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
                    {dataType.label}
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
                    Required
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
