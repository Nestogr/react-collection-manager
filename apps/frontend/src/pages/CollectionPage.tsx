import { useId, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Folder, Package, Plus, Search } from "lucide-react";
import type { Category, Item } from "shared";
import { buttonStyles, focusRing } from "../components/buttonStyles";
import { EmptyState } from "../components/EmptyState";
import { fieldClass, labelClass } from "../components/formStyles";
import { LoadingMessage } from "../components/LoadingMessage";
import { MissingRequiredWarning } from "../components/MissingRequiredWarning";
import { NoCategoriesState } from "../components/NoCategoriesState";
import { PageHeader } from "../components/PageHeader";
import { RetryAlert } from "../components/RetryAlert";
import { useAsync, type AsyncState } from "../hooks/useAsync";
import { getCategories } from "../services/category.service";
import { getItems } from "../services/item.service";
import { resolveImageUrl } from "../utils/images";
import { findCategoryParam, itemPath, newItemPath } from "../utils/routes";

interface CollectionData {
  items: Item[];
  categories: Category[];
}

const FILTER_UPDATE = { collectionFilter: true };

async function loadCollection(): Promise<CollectionData> {
  const [items, categories] = await Promise.all([getItems(), getCategories()]);
  return { items, categories };
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

function isFilterUpdate(state: unknown) {
  return (state as typeof FILTER_UPDATE | null)?.collectionFilter === true;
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
  const location = useLocation();
  const [seenLocationKey, setSeenLocationKey] = useState(location.key);
  const [filtersKey, setFiltersKey] = useState(0);

  if (location.key !== seenLocationKey) {
    setSeenLocationKey(location.key);
    if (!isFilterUpdate(location.state)) setFiltersKey((key) => key + 1);
  }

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
  return <CollectionGrid key={filtersKey} {...state.data} categoryId={categoryId} />;
}

function CollectionGrid({
  items,
  categories,
  categoryId,
}: CollectionData & { categoryId: number | null }) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const searchId = useId();
  const categoryFilterId = useId();
  const resultsId = useId();

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const attentionCount = items.filter((item) => item.missingRequired.length > 0).length;
  const needsAttention = attentionCount > 0 && searchParams.get("attention") === "1";
  const normalizedQuery = normalize(query.trim());
  const visibleItems = items.filter(
    (item) =>
      (categoryId === null || item.categoryId === categoryId) &&
      (!needsAttention || item.missingRequired.length > 0) &&
      normalize(item.name).includes(normalizedQuery)
  );

  function updateFilter(name: string, value: string | null) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true, state: FILTER_UPDATE }
    );
  }

  function clearFilters() {
    setQuery("");
    setSearchParams({}, { replace: true, state: FILTER_UPDATE });
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end gap-3">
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
              onChange={(event) => {
                setQuery(event.target.value);
                updateFilter("q", event.target.value);
              }}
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
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          {t("collection.results", { count: visibleItems.length })}
        </p>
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
      </div>

      <div id={resultsId}>
        {visibleItems.length === 0 ? (
          <EmptyState
            description={t("collection.noMatches")}
            action={
              <button type="button" onClick={clearFilters} className={buttonStyles.secondary}>
                {t("collection.clearFilters")}
              </button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {visibleItems.map((item) => (
              <li key={item.id}>
                <ItemCard item={item} categoryName={categoryNames.get(item.categoryId) ?? ""} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function ItemCard({ item, categoryName }: { item: Item; categoryName: string }) {
  return (
    <Link
      to={itemPath(item.id)}
      className={`group flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-white transition-colors hover:border-slate-400 ${focusRing}`}
    >
      <div className="aspect-square border-b border-rule bg-slate-50">
        {item.image ? (
          <img
            src={resolveImageUrl(item.image)}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-slate-300">
            <Package size={40} strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 font-medium break-words text-ink group-hover:text-accent">
          {item.name}
        </span>
        <span className="flex items-center gap-1.5 text-sm text-muted">
          <Folder size={14} aria-hidden="true" className="shrink-0 text-accent" />
          <span className="truncate">{categoryName}</span>
        </span>
        <div className="mt-auto pt-1">
          <MissingRequiredWarning names={item.missingRequired} short />
        </div>
      </div>
    </Link>
  );
}
