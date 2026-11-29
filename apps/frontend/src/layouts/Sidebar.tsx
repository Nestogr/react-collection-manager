import { useId, type KeyboardEvent, type Ref } from "react";
import { Folder, House, Languages, ListChecks, type LucideIcon, Package, X } from "lucide-react";
import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "../components/buttonStyles";
import { fieldClass, labelClass } from "../components/formStyles";
import { LANGUAGE_NAMES, LANGUAGES } from "../i18n";
import { Brand } from "./Brand";

export interface SidebarLink {
  labelKey: string;
  path: string;
  icon: LucideIcon;
}

const routes: SidebarLink[] = [
  { labelKey: "nav.home", path: "/", icon: House },
  { labelKey: "nav.categories", path: "/categories", icon: Folder },
  { labelKey: "nav.attributes", path: "/attributes", icon: ListChecks },
  { labelKey: "nav.items", path: "/items", icon: Package },
];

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
        {routes.map((link, index) => {
          const Icon = link.icon;
          return (
            <li key={link.path}>
              <NavLink
                ref={index === 0 ? firstLinkRef : undefined}
                to={link.path}
                end={link.path === "/"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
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
                        isActive ? "text-accent" : "text-slate-400 group-hover:text-ink"
                      }`}
                    />
                    {t(link.labelKey)}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-col gap-1.5 px-2 pt-8">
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
      </div>
    </nav>
  );
}
