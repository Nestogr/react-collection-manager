import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, useParams } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Copy, Folder, Pencil, Trash2 } from "lucide-react";
import type { Category, CategoryAttributeWithAttribute, Item } from "shared";
import { FavoriteButton } from "../components/FavoriteButton";
import { ItemGallery } from "../components/ItemGallery";
import { useToast } from "../context/toastContext";
import { buttonStyles } from "../components/buttonStyles";
import { DeleteConfirmation } from "../components/DeleteConfirmation";
import { ItemNotFound } from "../components/ItemNotFound";
import { LoadingMessage } from "../components/LoadingMessage";
import { MissingRequiredWarning } from "../components/MissingRequiredWarning";
import { RetryAlert } from "../components/RetryAlert";
import { linkClass } from "../components/formStyles";
import { useAsync } from "../hooks/useAsync";
import { getApiErrorMessage, orNullIfNotFound } from "../services/apiClient";
import { getSortedCategoryAttributes } from "../services/category-attribute.service";
import { getCategoryById } from "../services/category.service";
import { getItemAttributeValueMap } from "../services/item-attribute-value.service";
import { deleteItem, duplicateItem, getItemById, setItemFavorite } from "../services/item.service";
import { formatAttributeValue } from "../utils/attributeValues";
import { isHttpLink } from "../utils/images";
import { collectionBack, collectionNeighbours } from "../utils/collectionSession";
import { itemEditPath, itemPath, parseId, ROUTES } from "../utils/routes";

interface ItemPageData {
  item: Item;
  category: Category;
  fields: CategoryAttributeWithAttribute[];
  values: Map<number, string>;
}

async function loadItemPage(id: number): Promise<ItemPageData | null> {
  const [item, values] = await Promise.all([
    orNullIfNotFound(getItemById(id)),
    orNullIfNotFound(getItemAttributeValueMap(id)),
  ]);
  if (!item || !values) return null;
  const [category, fields] = await Promise.all([
    getCategoryById(item.categoryId),
    getSortedCategoryAttributes(item.categoryId),
  ]);
  return { item, category, fields, values };
}

export function ItemDetailPage() {
  const { t } = useTranslation();
  const id = parseId(useParams().id);
  const { state, retry } = useAsync(
    id === null ? null : String(id),
    () => loadItemPage(id ?? 0),
    t("items.loadItemError")
  );

  if (id === null) return <ItemNotFound />;
  if (state.status === "loading") return <LoadingMessage message={t("items.loadingItem")} />;
  if (state.status === "error") return <RetryAlert message={state.message} onRetry={retry} />;
  if (state.data === null) return <ItemNotFound />;
  return <ItemDetail data={state.data} />;
}

function ItemDetail({ data: { item, category, fields, values } }: { data: ItemPageData }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const notify = useToast();
  const [favorite, setFavorite] = useState(item.favorite);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);

  function requestDelete() {
    flushSync(() => setIsConfirmingDelete(true));
    keepButtonRef.current?.focus();
  }

  function cancelDelete() {
    flushSync(() => {
      setIsConfirmingDelete(false);
      setDeleteError(null);
    });
    deleteButtonRef.current?.focus();
  }

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await deleteItem(item.id);
      notify(t("common.deleted", { name: item.name }));
      void navigate(collectionBack().to);
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, t("items.deleteError")));
    } finally {
      setIsDeleting(false);
    }
  }

  async function toggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    setActionError(null);
    try {
      await setItemFavorite(item.id, next);
    } catch (error) {
      setFavorite(!next);
      setActionError(getApiErrorMessage(error, t("favorites.error")));
    }
  }

  async function duplicate() {
    setIsDuplicating(true);
    setActionError(null);
    try {
      const copy = await duplicateItem(item.id);
      notify(t("items.duplicated", { name: copy.name }));
      void navigate(itemEditPath(copy.id));
    } catch (error) {
      setActionError(getApiErrorMessage(error, t("items.duplicateError")));
    } finally {
      setIsDuplicating(false);
    }
  }

  const { previous, next } = collectionNeighbours(item.id);
  const back = collectionBack();

  return (
    <article className="flex flex-col gap-8">
      <nav
        aria-label={t("collection.itemNav")}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Link to={back.to} className={`${buttonStyles.ghost} -ml-2.5`}>
          <ChevronLeft size={16} aria-hidden="true" />
          {t(back.labelKey)}
        </Link>
        <div className="flex gap-1">
          {previous !== null ? (
            <Link to={itemPath(previous)} className={buttonStyles.ghost}>
              <ChevronLeft size={16} aria-hidden="true" />
              {t("collection.previous")}
            </Link>
          ) : null}
          {next !== null ? (
            <Link to={itemPath(next)} className={buttonStyles.ghost}>
              {t("collection.next")}
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </nav>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <ItemGallery images={item.images} name={item.name} />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight break-words text-ink">
                {item.name}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-muted">
                <Folder size={16} aria-hidden="true" className="text-accent" />
                {category.name}
              </p>
            </div>
            {!isConfirmingDelete && (
              <div className="flex flex-wrap gap-1">
                <FavoriteButton
                  name={item.name}
                  favorite={favorite}
                  onToggle={() => void toggleFavorite()}
                />
                <Link to={itemEditPath(item.id)} className={buttonStyles.secondary}>
                  <Pencil size={16} aria-hidden="true" />
                  {t("common.edit")}
                </Link>
                <button
                  type="button"
                  disabled={isDuplicating}
                  onClick={() => void duplicate()}
                  className={buttonStyles.secondary}
                >
                  <Copy size={16} aria-hidden="true" />
                  {t("items.duplicate")}
                </button>
                <button
                  ref={deleteButtonRef}
                  type="button"
                  onClick={requestDelete}
                  aria-label={t("common.deleteName", { name: item.name })}
                  className={buttonStyles.ghostDanger}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  {t("common.delete")}
                </button>
              </div>
            )}
          </header>

          {actionError && (
            <p role="alert" className="text-sm text-danger">
              {actionError}
            </p>
          )}

          <DeleteConfirmation
            open={isConfirmingDelete}
            name={item.name}
            message={t("items.deleteMessage", { name: item.name })}
            confirmLabel={t("items.confirmDelete")}
            error={deleteError}
            isDeleting={isDeleting}
            cancelButtonRef={keepButtonRef}
            onConfirm={() => void confirmDelete()}
            onCancel={cancelDelete}
          />

          {item.description && (
            <p className="max-w-prose break-words whitespace-pre-line text-ink">
              {item.description}
            </p>
          )}

          <MissingRequiredWarning names={item.missingRequired} />
        </div>
      </div>

      <section aria-labelledby="item-details">
        <h2 id="item-details" className="mb-3 text-lg font-semibold text-ink">
          {t("items.details")}
        </h2>
        {fields.length === 0 ? (
          <p className="text-muted">
            <Trans
              i18nKey="items.noDetails"
              values={{ category: category.name }}
              components={{ a: <Link to={ROUTES.categories} className={linkClass} /> }}
            />
          </p>
        ) : (
          <dl className="grid divide-y divide-rule rounded-lg border border-rule bg-white sm:grid-cols-[minmax(10rem,auto)_1fr] sm:divide-y-0">
            {fields.map((field) => {
              const value = values.get(field.attributeId);
              return (
                <div
                  key={field.attributeId}
                  className="grid items-baseline gap-1 px-5 py-3 sm:col-span-2 sm:grid-cols-subgrid sm:border-t sm:border-rule sm:first:border-t-0"
                >
                  <dt className="text-sm font-medium text-muted">{field.attributeName}</dt>
                  <dd className="break-words text-ink">
                    {value !== undefined ? (
                      field.attributeDataType === "url" && isHttpLink(value) ? (
                        <a
                          href={value}
                          target="_blank"
                          rel="noreferrer noopener"
                          className={linkClass}
                        >
                          {value}
                        </a>
                      ) : (
                        formatAttributeValue(
                          value,
                          field.attributeDataType,
                          i18n.language,
                          field.attributeUnit
                        )
                      )
                    ) : field.required ? (
                      <span className="text-warning">{t("items.requiredNoValue")}</span>
                    ) : (
                      <span className="text-slate-400">{t("items.noValue")}</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>
    </article>
  );
}
