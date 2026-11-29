import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Category, Item } from "shared";
import { ItemForm } from "../components/ItemForm";
import { ItemNotFound } from "../components/ItemNotFound";
import { LoadingMessage } from "../components/LoadingMessage";
import { NoCategoriesState } from "../components/NoCategoriesState";
import { PageHeader } from "../components/PageHeader";
import { RetryAlert } from "../components/RetryAlert";
import { useAsync } from "../hooks/useAsync";
import { orNullIfNotFound } from "../services/apiClient";
import { getCategories } from "../services/category.service";
import { createItem, getItemById, updateItem, type ItemInput } from "../services/item.service";
import { findCategoryParam, itemPath, parseId, ROUTES } from "../utils/routes";

interface EditorData {
  categories: Category[];
  item: Item | null;
}

async function loadEditor(id: number | null): Promise<EditorData> {
  const [categories, item] = await Promise.all([
    getCategories(),
    id === null ? null : orNullIfNotFound(getItemById(id)),
  ]);
  return { categories, item };
}

export function ItemEditorPage() {
  const { t } = useTranslation();
  const param = useParams().id;
  const [searchParams] = useSearchParams();
  const isEditing = param !== undefined;
  const id = parseId(param);
  const { state, retry } = useAsync(
    isEditing && id === null ? null : String(id ?? "new"),
    () => loadEditor(id),
    t("items.loadItemError")
  );

  if (isEditing && id === null) return <ItemNotFound />;
  if (state.status === "loading") return <LoadingMessage message={t("items.loadingItem")} />;
  if (state.status === "error") return <RetryAlert message={state.message} onRetry={retry} />;

  const { categories, item } = state.data;
  if (isEditing && !item) return <ItemNotFound />;
  if (categories.length === 0) return <NoCategoriesState />;
  return (
    <ItemEditor
      key={item?.id ?? "new"}
      item={item}
      categories={categories}
      defaultCategoryId={findCategoryParam(searchParams, categories)}
    />
  );
}

interface ItemEditorProps {
  item: Item | null;
  categories: Category[];
  defaultCategoryId: number | null;
}

function ItemEditor({ item, categories, defaultCategoryId }: ItemEditorProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);

  async function save(input: ItemInput) {
    setIsSaving(true);
    try {
      const saved = item ? await updateItem(item.id, input) : await createItem(input);
      void navigate(itemPath(saved.id));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title={item ? t("common.editName", { name: item.name }) : t("items.new")}
        description={item ? undefined : t("items.newDescription")}
      />
      <ItemForm
        item={item ?? undefined}
        defaultCategoryId={defaultCategoryId ?? undefined}
        categories={categories}
        submitLabel={item ? t("common.saveChanges") : t("items.add")}
        isSaving={isSaving}
        onSubmit={save}
        onCancel={() => void navigate(item ? itemPath(item.id) : ROUTES.collection)}
      />
    </div>
  );
}
