import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { LoadingMessage } from "../components/LoadingMessage";
import { PageHeader } from "../components/PageHeader";
import { ReportsSection } from "../components/ReportsSection";
import { RetryAlert } from "../components/RetryAlert";
import { linkClass } from "../components/formStyles";
import { useAsync } from "../hooks/useAsync";
import { loadSnapshot } from "../services/collection.service";
import { ROUTES } from "../utils/routes";

export function StatsPage() {
  const { t } = useTranslation();
  const { state, retry } = useAsync("stats", loadSnapshot, t("stats.loadError"));

  if (state.status === "loading") return <LoadingMessage message={t("stats.loading")} />;
  if (state.status === "error") return <RetryAlert message={state.message} onRetry={retry} />;

  const { items, categories, attributes } = state.data;
  const favorites = items.filter((item) => item.favorite).length;
  const needsAttention = items.filter((item) => item.missingRequired.length > 0).length;
  const perCategory = new Map<number, number>();
  for (const item of items)
    perCategory.set(item.categoryId, (perCategory.get(item.categoryId) ?? 0) + 1);
  const counts = categories
    .map((category) => ({ category, count: perCategory.get(category.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.category.name.localeCompare(b.category.name));
  const largest = Math.max(1, ...counts.map((entry) => entry.count));

  const totals = [
    { label: t("stats.items"), value: items.length, to: ROUTES.collection },
    { label: t("stats.categories"), value: categories.length, to: ROUTES.categories },
    { label: t("stats.attributes"), value: attributes.length, to: ROUTES.attributes },
    { label: t("stats.favorites"), value: favorites, to: `${ROUTES.collection}?fav=1` },
    {
      label: t("stats.needsAttention"),
      value: needsAttention,
      to: `${ROUTES.collection}?attention=1`,
    },
  ];

  return (
    <div className="flex flex-col">
      <PageHeader title={t("stats.title")} description={t("stats.description")} />

      <dl className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {totals.map((total) => (
          <div key={total.label} className="rounded-lg border border-rule bg-white p-4">
            <dt className="text-sm text-muted">
              <Link to={total.to} className={linkClass}>
                {total.label}
              </Link>
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-ink">{total.value}</dd>
          </div>
        ))}
      </dl>

      <ReportsSection data={state.data} />

      <section aria-labelledby="by-category">
        <h2 id="by-category" className="mb-3 text-lg font-semibold text-ink">
          {t("stats.byCategory")}
        </h2>
        {counts.length === 0 ? (
          <p className="text-muted">{t("stats.noCategories")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {counts.map(({ category, count }) => (
              <li key={category.id}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <Link to={`${ROUTES.collection}?category=${category.id}`} className={linkClass}>
                    {category.name}
                  </Link>
                  <span className="text-muted">{t("collection.results", { count })}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${(count / largest) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
