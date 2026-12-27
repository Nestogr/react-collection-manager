import { useId, type KeyboardEvent, type Ref } from "react";
import {
  ArrowLeftRight,
  ChartColumn,
  Folder,
  LayoutGrid,
  Languages,
  ListChecks,
  ListTodo,
  LogOut,
  Users,
  type LucideIcon,
  Palette,
  X,
} from "lucide-react";
import { NavLink, useMatch } from "react-router";
import { useTranslation } from "react-i18next";
import { buttonStyles, focusRing } from "../components/buttonStyles";
import { fieldClass, labelClass } from "../components/formStyles";
import { useAuth } from "../context/authContext";
import { LANGUAGE_NAMES, LANGUAGES } from "../i18n";
import { ROUTES } from "../utils/routes";
import { setTheme, THEMES, useTheme, type Theme } from "../utils/theme";
import { Brand } from "./Brand";

interface SidebarNavLinkProps {
  to: string;
  icon: LucideIcon;
  label: string;
  highlighted?: boolean;
  linkRef?: Ref<HTMLAnchorElement>;
  onNavigate: () => void;
}

function SidebarNavLink({
  to,
  icon: Icon,
  label,
  highlighted = false,
  linkRef,
  onNavigate,
}: SidebarNavLinkProps) {
  return (
    <li>
      <NavLink
        ref={linkRef}
        to={to}
        end
        onClick={onNavigate}
        className={({ isActive }) =>
          `group flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${focusRing} ${
            isActive || highlighted
              ? "border-rule bg-white text-ink shadow-xs"
              : "border-transparent text-muted hover:bg-slate-100 hover:text-ink"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              size={18}
              aria-hidden="true"
              className={`shrink-0 transition-colors ${
                isActive || highlighted ? "text-accent" : "text-slate-400 group-hover:text-ink"
              }`}
            />
            {label}
          </>
        )}
      </NavLink>
    </li>
  );
}

interface SidebarProps {
  id: string;
  isDrawer: boolean;
  isOpen: boolean;
  firstLinkRef: Ref<HTMLAnchorElement>;
  onClose: () => void;
  onNavigate: () => void;
}

export function Sidebar({ id, isDrawer, isOpen, firstLinkRef, onClose, onNavigate }: SidebarProps) {
  const { t, i18n } = useTranslation();
  const languageId = useId();
  const organizeId = useId();
  const themeId = useId();
  const theme = useTheme();
  const { user, signOut } = useAuth();
  const isOnItemPage = useMatch(`${ROUTES.itemsRoot}/*`) !== null;

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isDrawer && event.key === "Escape") onClose();
  }

  return (
    <nav
      id={id}
      aria-label={t("layout.mainNav")}
      inert={isDrawer && !isOpen}
      onKeyDown={handleKeyDown}
      className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto border-r border-rule bg-slate-50 px-3 py-4 transition-transform duration-200 ease-out motion-reduce:transition-none md:sticky md:top-0 md:z-auto md:h-screen md:w-60 md:shrink-0 md:translate-x-0 ${
        isOpen ? "translate-x-0 shadow-xl md:shadow-none" : "-translate-x-full"
      }`}
    >
      <div className="mb-6 flex min-h-10 items-center justify-between gap-2 px-2">
        <Brand />
        {isDrawer && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("layout.closeMenu")}
            className={buttonStyles.icon}
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <ul className="flex flex-col gap-0.5">
        <SidebarNavLink
          to={ROUTES.collection}
          icon={LayoutGrid}
          label={t("nav.collection")}
          highlighted={isOnItemPage}
          linkRef={firstLinkRef}
          onNavigate={onNavigate}
        />
        <SidebarNavLink
          to={ROUTES.backlog}
          icon={ListTodo}
          label={t("nav.backlog")}
          onNavigate={onNavigate}
        />
      </ul>

      <p id={organizeId} className="mt-6 mb-1 px-3 text-xs font-medium text-muted">
        {t("nav.organize")}
      </p>
      <ul aria-labelledby={organizeId} className="flex flex-col gap-0.5">
        <SidebarNavLink
          to={ROUTES.categories}
          icon={Folder}
          label={t("nav.categories")}
          onNavigate={onNavigate}
        />
        <SidebarNavLink
          to={ROUTES.attributes}
          icon={ListChecks}
          label={t("nav.attributes")}
          onNavigate={onNavigate}
        />
        <SidebarNavLink
          to={ROUTES.stats}
          icon={ChartColumn}
          label={t("nav.stats")}
          onNavigate={onNavigate}
        />
        <SidebarNavLink
          to={ROUTES.data}
          icon={ArrowLeftRight}
          label={t("nav.data")}
          onNavigate={onNavigate}
        />
        {user?.role === "admin" && (
          <SidebarNavLink
            to={ROUTES.users}
            icon={Users}
            label={t("nav.users")}
            onNavigate={onNavigate}
          />
        )}
      </ul>

      <div className="mt-auto flex flex-col gap-1.5 px-2 pt-8">
        <label htmlFor={themeId} className={`${labelClass} flex items-center gap-1.5`}>
          <Palette size={16} aria-hidden="true" />
          {t("layout.theme")}
        </label>
        <select
          id={themeId}
          value={theme}
          onChange={(event) => setTheme(event.target.value as Theme)}
          className={`${fieldClass} mb-3 text-sm`}
        >
          {THEMES.map((option) => (
            <option key={option} value={option}>
              {t(`layout.themes.${option}`)}
            </option>
          ))}
        </select>
        <label htmlFor={languageId} className={`${labelClass} flex items-center gap-1.5`}>
          <Languages size={16} aria-hidden="true" />
          {t("layout.language")}
        </label>
        <select
          id={languageId}
          value={i18n.resolvedLanguage}
          onChange={(event) => void i18n.changeLanguage(event.target.value)}
          className={`${fieldClass} text-sm`}
        >
          {LANGUAGES.map((language) => (
            <option key={language} value={language} lang={language}>
              {LANGUAGE_NAMES[language]}
            </option>
          ))}
        </select>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-rule pt-3">
          <span className="min-w-0 truncate text-sm text-muted" title={user?.username}>
            {user?.username}
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label={t("auth.signOut")}
            title={t("auth.signOut")}
            className={buttonStyles.icon}
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );
}
