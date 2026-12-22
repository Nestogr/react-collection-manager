import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  CheckSquare,
  LayoutGrid,
  Plus,
  Search,
  Table,
} from "lucide-react";
import type { AttributeFilter, Item, Report } from "shared";
import { AttributeFilters } from "../components/AttributeFilters";
import { BulkBar } from "../components/BulkBar";
import { buttonStyles } from "../components/buttonStyles";
import { EmptyState } from "../components/EmptyState";
import { HomeReports } from "../components/HomeReports";
import { fieldClass, labelClass } from "../components/formStyles";
import { ItemCard } from "../components/ItemCard";
import { ItemsTable } from "../components/ItemsTable";
import { LoadingMessage } from "../components/LoadingMessage";
import { NoCategoriesState } from "../components/NoCategoriesState";
import { PageHeader } from "../components/PageHeader";
import { RetryAlert } from "../components/RetryAlert";
import { useToast } from "../context/toastContext";
import { useAsync, type AsyncState } from "../hooks/useAsync";
import { getApiErrorMessage } from "../services/apiClient";
import { getCategoryAttributes } from "../services/category-attribute.service";
import { loadSnapshot, type Snapshot } from "../services/collection.service";
import { deleteItem, setItemFavorite, updateItem } from "../services/item.service";
import { getReports } from "../services/report.service";
import {
  FILTER_PARAM,
  matchesFilters,
  matchesQuery,
  normalize,
  parseFilters,
  parseSort,
  parseView,
  serializeFilter,
  sortItems,
} from "../utils/collectionFilters";
import { rememberCollectionView } from "../utils/collectionSession";
import { findCategoryParam, newItemPath } from "../utils/routes";

const PAGE_SIZE = 48;
const QUERY_DELAY_MS = 250;
const KEPT_PARAMS = ["sort", "dir", "view"];

interface CollectionData extends Snapshot {
  /** null when they couldn't be loaded, which mustn't keep the collection from showing. */
  reports: Report[] | null;
}

// Loaded together so the statistics don't push the collection down after it appears.
async function loadCollection(): Promise<CollectionData> {
  const [snapshot, reports] = await Promise.all([loadSnapshot(), getReports().catch(() => null)]);
  return { ...snapshot, reports };
}

export function CollectionPage() {
  const { t } = useTranslation();
  const { state, retry } = useAsync("collection", loadCollection, t("collection.loadError"));
  const [searchParams] = useSearchParams();
  const data = state.status === "ready" ? state.data : null;
  const categoryId = data ? findCategoryParam(searchParams, data.categories) : null;

  return (
    <div className="flex flex-col">
      <PageHeader
        title={t("collection.title")}
        description={t("collection.description")}
        action={
          data &&
          data.categories.length > 0 && (
            <Link to={newItemPath(categoryId)} className={buttonStyles.primary}>
              <Plus size={18} aria-hidden="true" />
              {t("items.add")}
            </Link>
          )
        }
      />
      <CollectionContent state={state} retry={retry} categoryId={categoryId} />
    </div>
  );
}

interface CollectionContentProps {
  state: AsyncState<CollectionData>;
  retry: () => void;
  categoryId: number | null;
}

function CollectionContent({ state, retry, categoryId }: CollectionContentProps) {
  const { t } = useTranslation();
  if (state.status === "loading") return <LoadingMessage message={t("collection.loading")} />;
  if (state.status === "error") return <RetryAlert message={state.message} onRetry={retry} />;
  if (state.data.categories.length === 0) return <NoCategoriesState />;
  if (state.data.items.length === 0) {
    return (
      <EmptyState
        title={t("collection.emptyTitle")}
        description={t("collection.emptyDescription")}
        action={
          <Link to={newItemPath()} className={buttonStyles.primary}>
            <Plus size={18} aria-hidden="true" />
            {t("items.emptyAction")}
          </Link>
        }
      />
    );
  }
  return <CollectionGrid {...state.data} categoryId={categoryId} onChanged={retry} />;
}

interface CollectionGridProps extends CollectionData {
  categoryId: number | null;
  onChanged: () => void;
}

function CollectionGrid({
  items: loadedItems,
  categories,
  attributes,
  reports,
  categoryId,
  onChanged,
}: CollectionGridProps) {
  const { t } = useTranslation();
  const notify = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [favoriteOverrides, setFavoriteOverrides] = useState(() => new Map<number, boolean>());
  const [actionError, setActionError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set<number>());
  const [isWorking, setIsWorking] = useState(false);
  const [retriedReports, setRetriedReports] = useState<Report[] | null>(null);
  const searchId = useId();
  const categoryFilterId = useId();
  const sortId = useId();
  const resultsId = useId();

  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const lastWrittenQuery = useRef(urlQuery);
  const queryTimer = useRef<number | undefined>(undefined);
  const items = useMemo(
    () =>
      loadedItems.map((item) =>
        favoriteOverrides.has(item.id)
          ? { ...item, favorite: favoriteOverrides.get(item.id)! }
          : item
      ),
    [loadedItems, favoriteOverrides]
  );
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );
  const featuredAttributes = attributes.filter((attribute) => attribute.featured);
  const filters = useMemo(() => parseFilters(searchParams, attributes), [searchParams, attributes]);
  const sort = useMemo(() => parseSort(searchParams, attributes), [searchParams, attributes]);
  const isTable = parseView(searchParams) === "table";
  const onlyFavorites = searchParams.get("fav") === "1";
  const attentionCount = useMemo(
    () => items.filter((item) => item.missingRequired.length > 0).length,
    [items]
  );
  const needsAttention = attentionCount > 0 && searchParams.get("attention") === "1";
  const favoriteCount = items.filter((item) => item.favorite).length;

  const visibleItems = useMemo(() => {
    const normalizedQuery = normalize(query.trim());
    return sortItems(
      items.filter(
        (item) =>
          (categoryId === null || item.categoryId === categoryId) &&
          (!needsAttention || item.missingRequired.length > 0) &&
          (!onlyFavorites || item.favorite) &&
          matchesQuery(item, normalizedQuery) &&
          matchesFilters(item, filters, attributes)
      ),
      sort,
      attributes,
      categoryNames
    );
  }, [
    items,
    query,
    categoryId,
    needsAttention,
    onlyFavorites,
    filters,
    sort,
    attributes,
    categoryNames,
  ]);
  const snapshot = useMemo(
    () => ({ items, categories, attributes }),
    [items, categories, attributes]
  );
  const homeReports = retriedReports ?? reports;
  const shownItems = visibleItems.slice(0, limit);
  const search = searchParams.toString();
  const visibleKey = visibleItems.map((item) => item.id).join(",");
  const hasActiveFilters =
    query !== "" ||
    categoryId !== null ||
    needsAttention ||
    onlyFavorites ||
    filters.some((filter) => filter.value.trim() !== "");

  useEffect(() => {
    rememberCollectionView(
      search ? `?${search}` : "",
      visibleKey === "" ? [] : visibleKey.split(",").map(Number)
    );
  }, [search, visibleKey]);

  useEffect(() => {
    if (queryTimer.current !== undefined || urlQuery === lastWrittenQuery.current) return;
    lastWrittenQuery.current = urlQuery;
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => () => window.clearTimeout(queryTimer.current), []);

  function changeQuery(value: string) {
    setQuery(value);
    window.clearTimeout(queryTimer.current);
    queryTimer.current = window.setTimeout(() => {
      queryTimer.current = undefined;
      lastWrittenQuery.current = value;
      updateFilter("q", value);
    }, QUERY_DELAY_MS);
  }

  function updateParams(change: (next: URLSearchParams) => void) {
    setLimit(PAGE_SIZE);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        change(next);
        return next;
      },
      { replace: true, flushSync: true }
    );
  }

  function updateFilter(name: string, value: string | null) {
    updateParams((next) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
  }

  function updateAttributeFilters(next: AttributeFilter[]) {
    updateParams((params) => {
      params.delete(FILTER_PARAM);
      for (const filter of next) params.append(FILTER_PARAM, serializeFilter(filter));
    });
  }

  function clearFilters() {
    window.clearTimeout(queryTimer.current);
    queryTimer.current = undefined;
    lastWrittenQuery.current = "";
    setQuery("");
    updateParams((next) => {
      for (const name of [...next.keys()]) {
        if (!KEPT_PARAMS.includes(name)) next.delete(name);
      }
    });
  }

  async function retryReports() {
    try {
      setRetriedReports(await getReports());
    } catch {
      // The alert stays, ready for another try.
    }
  }

  async function toggleFavorite(item: Item) {
    const favorite = !item.favorite;
    setActionError(null);
    setFavoriteOverrides((current) => new Map(current).set(item.id, favorite));
    try {
      await setItemFavorite(item.id, favorite);
    } catch (error) {
      setFavoriteOverrides((current) => new Map(current).set(item.id, !favorite));
      setActionError(getApiErrorMessage(error, t("favorites.error")));
    }
  }

  function toggleSelected(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function stopSelecting() {
    setSelecting(false);
    setSelectedIds(new Set());
    setActionError(null);
  }

  async function deleteSelected() {
    setIsWorking(true);
    setActionError(null);
    const ids = [...selectedIds];
    const results = await Promise.allSettled(ids.map((id) => deleteItem(id)));
    const failed = results.filter((result) => result.status === "rejected").length;
    setIsWorking(false);
    stopSelecting();
    if (failed === 0) notify(t("bulk.deleted", { count: ids.length }));
    else notify(t("bulk.deleteFailed", { count: failed }));
    onChanged();
  }

  async function moveSelected(targetCategoryId: number) {
    setIsWorking(true);
    setActionError(null);
    let failed = 0;
    let moved = 0;
    try {
      const targetFields = await getCategoryAttributes(targetCategoryId);
      const targetAttributeIds = new Set(targetFields.map((field) => field.attributeId));
      for (const item of items.filter((entry) => selectedIds.has(entry.id))) {
        if (item.categoryId === targetCategoryId) continue;
        try {
          await updateItem(item.id, {
            name: item.name,
            categoryId: targetCategoryId,
            description: item.description,
            images: item.images,
            attributeValues: item.values.filter((entry) =>
              targetAttributeIds.has(entry.attributeId)
            ),
          });
          moved += 1;
        } catch {
          failed += 1;
        }
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, t("bulk.moveError")));
      setIsWorking(false);
      return;
    }
    setIsWorking(false);
    stopSelecting();
    if (failed > 0) notify(t("bulk.moveFailed", { count: failed }));
    else notify(t("bulk.moved", { count: moved }));
    onChanged();
  }

  return (
    <>
      {homeReports ? (
        <HomeReports reports={homeReports} data={snapshot} />
      ) : (
        <RetryAlert message={t("reports.loadError")} onRetry={() => void retryReports()} />
      )}

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-1.5">
          <label htmlFor={searchId} className={labelClass}>
            {t("collection.search")}
          </label>
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              placeholder={t("collection.searchPlaceholder")}
              onChange={(event) => changeQuery(event.target.value)}
              aria-controls={resultsId}
              className={`${fieldClass} pl-9`}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={categoryFilterId} className={labelClass}>
            {t("items.category")}
          </label>
          <select
            id={categoryFilterId}
            value={categoryId ?? ""}
            onChange={(event) => updateFilter("category", event.target.value)}
            aria-controls={resultsId}
            className={fieldClass}
          >
            <option value="">{t("items.allCategories")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={sortId} className={labelClass}>
            {t("collection.sortBy")}
          </label>
          <div className="flex gap-1">
            <select
              id={sortId}
              value={sort.field}
              onChange={(event) =>
                updateFilter("sort", event.target.value === "name" ? null : event.target.value)
              }
              aria-controls={resultsId}
              className={fieldClass}
            >
              <option value="name">{t("collection.sortName")}</option>
              <option value="added">{t("collection.sortAdded")}</option>
              <option value="category">{t("collection.sortCategory")}</option>
              {attributes.length > 0 && (
                <optgroup label={t("collection.sortAttributes")}>
                  {attributes.map((attribute) => (
                    <option key={attribute.id} value={`attr:${attribute.id}`}>
                      {attribute.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button
              type="button"
              onClick={() => updateFilter("dir", sort.direction === "asc" ? "desc" : null)}
              aria-label={t(
                sort.direction === "asc" ? "collection.sortAscending" : "collection.sortDescending"
              )}
              aria-controls={resultsId}
              className={buttonStyles.secondary}
            >
              {sort.direction === "asc" ? (
                <ArrowUpNarrowWide size={18} aria-hidden="true" />
              ) : (
                <ArrowDownNarrowWide size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      <AttributeFilters
        attributes={attributes}
        filters={filters}
        controlsId={resultsId}
        onChange={updateAttributeFilters}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          {t("collection.results", { count: visibleItems.length })}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {favoriteCount > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={onlyFavorites}
                onChange={(event) => updateFilter("fav", event.target.checked ? "1" : null)}
                aria-controls={resultsId}
                className="size-4 accent-accent"
              />
              {t("favorites.only", { count: favoriteCount })}
            </label>
          )}
          {attentionCount > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={needsAttention}
                onChange={(event) => updateFilter("attention", event.target.checked ? "1" : null)}
                aria-controls={resultsId}
                className="size-4 accent-accent"
              />
              {t("collection.needsAttention", { count: attentionCount })}
            </label>
          )}
          <button
            type="button"
            aria-pressed={selecting}
            onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
            className={buttonStyles.ghost}
          >
            <CheckSquare size={16} aria-hidden="true" />
            {selecting ? t("bulk.done") : t("bulk.select")}
          </button>
          <div role="group" aria-label={t("collection.view")} className="flex gap-1">
            <button
              type="button"
              aria-pressed={!isTable}
              onClick={() => updateFilter("view", null)}
              aria-label={t("collection.viewGrid")}
              className={`${buttonStyles.icon} ${!isTable ? "bg-slate-100 text-ink" : ""}`}
            >
              <LayoutGrid size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={isTable}
              onClick={() => updateFilter("view", "table")}
              aria-label={t("collection.viewTable")}
              className={`${buttonStyles.icon} ${isTable ? "bg-slate-100 text-ink" : ""}`}
            >
              <Table size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {selecting && (
        <BulkBar
          count={selectedIds.size}
          visibleCount={visibleItems.length}
          categories={categories}
          isWorking={isWorking}
          error={actionError}
          onSelectAll={() => setSelectedIds(new Set(visibleItems.map((item) => item.id)))}
          onClear={() => setSelectedIds(new Set())}
          onMove={(target) => void moveSelected(target)}
          onDelete={() => void deleteSelected()}
        />
      )}
      {!selecting && actionError && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {actionError}
        </p>
      )}

      <div id={resultsId}>
        {visibleItems.length === 0 ? (
          <EmptyState
            description={t("collection.noMatches")}
            action={
              hasActiveFilters ? (
                <button type="button" onClick={clearFilters} className={buttonStyles.secondary}>
                  {t("collection.clearFilters")}
                </button>
              ) : undefined
            }
          />
        ) : isTable ? (
          <ItemsTable
            items={shownItems}
            categoryNames={categoryNames}
            columns={featuredAttributes}
            selecting={selecting}
            selectedIds={selectedIds}
            onSelect={toggleSelected}
            onToggleFavorite={(item) => void toggleFavorite(item)}
          />
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shownItems.map((item) => (
              <li key={item.id}>
                <ItemCard
                  item={item}
                  categoryName={categoryNames.get(item.categoryId) ?? ""}
                  featuredAttributes={featuredAttributes}
                  selecting={selecting}
                  selected={selectedIds.has(item.id)}
                  onSelect={() => toggleSelected(item.id)}
                  onToggleFavorite={() => void toggleFavorite(item)}
                />
              </li>
            ))}
          </ul>
        )}
        {shownItems.length < visibleItems.length && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setLimit((current) => current + PAGE_SIZE)}
              className={buttonStyles.secondary}
            >
              {t("collection.showMore", {
                shown: shownItems.length,
                total: visibleItems.length,
              })}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
