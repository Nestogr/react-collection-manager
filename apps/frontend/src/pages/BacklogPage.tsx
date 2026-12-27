import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Attribute, Category, Item } from "shared";
import { BacklogCard } from "../components/BacklogCard";
import { BacklogTable } from "../components/BacklogTable";
import { buttonStyles } from "../components/buttonStyles";
import { EmptyState } from "../components/EmptyState";
import { fieldClass, labelClass } from "../components/formStyles";
import { LoadingMessage } from "../components/LoadingMessage";
import { NoCategoriesState } from "../components/NoCategoriesState";
import { PageHeader } from "../components/PageHeader";
import { RetryAlert } from "../components/RetryAlert";
import { ShowMore } from "../components/ShowMore";
import { ViewToggle } from "../components/ViewToggle";
import { useAsync } from "../hooks/useAsync";
import { useRememberList } from "../hooks/useRememberList";
import { getApiErrorMessage } from "../services/apiClient";
import { loadSnapshot, type Snapshot } from "../services/collection.service";
import { markItem } from "../services/item-attribute-value.service";
import { parseView, valueOfAttribute } from "../utils/collectionFilters";
import { findCategoryParam, parseId, ROUTES } from "../utils/routes";

const PAGE_SIZE = 48;
const STATUS_FILTERS = ["all", "pending", "done"] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number];

export function BacklogPage() {
  const { t } = useTranslation();
  const { state, retry } = useAsync("backlog", loadSnapshot, t("backlog.loadError"));

  return (
    <div className="flex flex-col">
      <PageHeader title={t("backlog.title")} description={t("backlog.description")} />
      {state.status === "loading" ? (
        <LoadingMessage message={t("backlog.loading")} />
      ) : state.status === "error" ? (
        <RetryAlert message={state.message} onRetry={retry} />
      ) : (
        <BacklogContent {...state.data} />
      )}
    </div>
  );
}

function BacklogContent({ items, categories, attributes }: Snapshot) {
  const { t } = useTranslation();
  const tracked = attributes.filter((attribute) => attribute.backlog);
  const trackedCategories = categories.filter((category) =>
    tracked.some((attribute) => attribute.categoryIds.includes(category.id))
  );

  if (categories.length === 0) return <NoCategoriesState />;
  if (tracked.length === 0) {
    return (
      <EmptyState
        title={t("backlog.noAttributesTitle")}
        description={t("backlog.noAttributesDescription")}
        action={
          <Link to={ROUTES.attributes} className={buttonStyles.primary}>
            {t("backlog.goToAttributes")}
          </Link>
        }
      />
    );
  }
  if (trackedCategories.length === 0) {
    return (
      <EmptyState
        title={t("backlog.unassignedTitle")}
        description={t("backlog.unassignedDescription")}
        action={
          <Link to={ROUTES.categories} className={buttonStyles.primary}>
            {t("backlog.goToCategories")}
          </Link>
        }
      />
    );
  }
  return (
    <BacklogBoard
      items={items}
      categories={trackedCategories}
      attributes={tracked}
      featuredAttributes={attributes.filter((attribute) => attribute.featured)}
    />
  );
}

interface BacklogBoardProps {
  items: Item[];
  categories: Category[];
  attributes: Attribute[];
  featuredAttributes: Attribute[];
}

function BacklogBoard({
  items: loadedItems,
  categories,
  attributes,
  featuredAttributes,
}: BacklogBoardProps) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [items, setItems] = useState(loadedItems);
  const [saving, setSaving] = useState(() => new Set<string>());
  const [saveError, setSaveError] = useState<string | null>(null);
  const activeFilterRef = useRef<HTMLButtonElement>(null);
  const categoryFieldId = useId();
  const attributeFieldId = useId();
  const progressId = useId();

  const categoryId = findCategoryParam(searchParams, categories) ?? categories[0]!.id;
  const available = attributes.filter((attribute) => attribute.categoryIds.includes(categoryId));
  const requestedId = parseId(searchParams.get("attribute"));
  const attribute = available.find((entry) => entry.id === requestedId) ?? available[0]!;
  const status = STATUS_FILTERS.find((entry) => entry === searchParams.get("status")) ?? "all";

  const isTable = parseView(searchParams) === "table";
  const columns = featuredAttributes.filter(
    (entry) => entry.id !== attribute.id && entry.categoryIds.includes(categoryId)
  );

  const keyOf = (item: Item) => `${item.id}:${attribute.id}`;
  const isDone = (item: Item) => valueOfAttribute(item, attribute.id) === "true";

  const categoryItems = items.filter((item) => item.categoryId === categoryId);
  const doneCount = categoryItems.filter(isDone).length;
  const counts: Record<StatusFilter, number> = {
    all: categoryItems.length,
    done: doneCount,
    pending: categoryItems.length - doneCount,
  };
  const percent = counts.all === 0 ? 0 : Math.round((counts.done / counts.all) * 100);
  const visibleItems = categoryItems.filter(
    (item) => status === "all" || isDone(item) === (status === "done")
  );
  const shownItems = visibleItems.slice(0, limit);
  useRememberList(searchParams.toString(), visibleItems, ROUTES.backlog);

  function updateParam(name: string, value: string) {
    setLimit(PAGE_SIZE);
    setSaveError(null);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set(name, value);
        return next;
      },
      { replace: true }
    );
  }

  function setMark(itemId: number, attributeId: number, done: boolean) {
    setItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              values: [
                ...item.values.filter((entry) => entry.attributeId !== attributeId),
                { attributeId, value: String(done) },
              ],
            }
          : item
      )
    );
  }

  async function toggle(item: Item) {
    const key = keyOf(item);
    const done = !isDone(item);
    setSaveError(null);
    // The card leaves a filtered list, taking the focus with it.
    flushSync(() => {
      setMark(item.id, attribute.id, done);
      setSaving((current) => new Set(current).add(key));
    });
    if (status !== "all") activeFilterRef.current?.focus();
    try {
      await markItem(item.id, attribute.id, done);
    } catch (error) {
      setMark(item.id, attribute.id, !done);
      setSaveError(getApiErrorMessage(error, t("backlog.saveError")));
    } finally {
      setSaving((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }

  const toggleProps = (item: Item) => ({
    itemName: item.name,
    attributeName: attribute.name,
    done: isDone(item),
    saving: saving.has(keyOf(item)),
    onToggle: () => void toggle(item),
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="flex min-w-48 flex-col gap-1.5">
          <label htmlFor={categoryFieldId} className={labelClass}>
            {t("items.category")}
          </label>
          <select
            id={categoryFieldId}
            value={categoryId}
            onChange={(event) => updateParam("category", event.target.value)}
            className={fieldClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-48 flex-col gap-1.5">
          <label htmlFor={attributeFieldId} className={labelClass}>
            {t("backlog.attribute")}
          </label>
          <select
            id={attributeFieldId}
            value={attribute.id}
            onChange={(event) => updateParam("attribute", event.target.value)}
            className={fieldClass}
          >
            {available.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {categoryItems.length === 0 ? (
        <EmptyState description={t("backlog.noItems")} action={null} />
      ) : (
        <>
          <div className="mb-6 rounded-lg border border-rule bg-white p-4">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-3">
              <p id={progressId} aria-live="polite" className="font-medium text-ink">
                {t("backlog.progress", { done: counts.done, total: counts.all })}
              </p>
              <span className="text-2xl font-semibold text-accent">
                {t("backlog.percent", { percent })}
              </span>
            </div>
            <div
              role="progressbar"
              aria-labelledby={progressId}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-3 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label={t("backlog.show")} className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((option) => (
                <button
                  key={option}
                  ref={option === status ? activeFilterRef : undefined}
                  type="button"
                  aria-pressed={option === status}
                  onClick={() => updateParam("status", option)}
                  className={`${buttonStyles.ghost} ${option === status ? "bg-slate-100 text-ink" : ""}`}
                >
                  {t(`backlog.filters.${option}`)} ({counts[option]})
                </button>
              ))}
            </div>
            <ViewToggle
              isTable={isTable}
              onChange={(table) => updateParam("view", table ? "table" : "grid")}
            />
          </div>

          {saveError && (
            <p role="alert" className="mb-4 text-sm text-danger">
              {saveError}
            </p>
          )}

          {visibleItems.length === 0 ? (
            <EmptyState
              description={t(status === "done" ? "backlog.noneDone" : "backlog.allDone")}
              action={null}
            />
          ) : isTable ? (
            <BacklogTable
              items={shownItems}
              attributeName={attribute.name}
              columns={columns}
              toggleProps={toggleProps}
            />
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {shownItems.map((item) => (
                <li key={item.id}>
                  <BacklogCard item={item} toggle={toggleProps(item)} />
                </li>
              ))}
            </ul>
          )}
          <ShowMore
            shown={shownItems.length}
            total={visibleItems.length}
            onClick={() => setLimit((current) => current + PAGE_SIZE)}
          />
        </>
      )}
    </>
  );
}
