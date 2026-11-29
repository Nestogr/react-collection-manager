import { useId, type KeyboardEvent, type Ref } from "react";
import { Folder, House, ListChecks, type LucideIcon, Package, X } from "lucide-react";
import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { fieldClass, labelClass } from "../components/formStyles";
import { LANGUAGE_NAMES, LANGUAGES } from "../i18n";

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
      className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-gray-400 bg-gray-50 p-4 transition-transform duration-200 ease-out motion-reduce:transition-none md:static md:z-auto md:translate-x-0 ${
        isOpen ? "translate-x-0 shadow-xl md:shadow-none" : "-translate-x-full"
      }`}
    >
      {isDrawer && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("layout.closeMenu")}
            className="rounded-lg p-2 text-gray-900 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {routes.map((link, index) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.path}
            ref={index === 0 ? firstLinkRef : undefined}
            to={link.path}
            end={link.path === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg p-2 focus-visible:outline-2 focus-visible:outline-accent ${
                isActive
                  ? "bg-accent/10 font-medium text-accent"
                  : "text-gray-900 hover:bg-gray-100"
              }`
            }
          >
            <Icon aria-hidden="true" />
            {t(link.labelKey)}
          </NavLink>
        );
      })}
      <div className="mt-6 flex flex-col gap-1.5 border-t border-gray-300 pt-4">
        <label htmlFor={languageId} className={labelClass}>
          {t("layout.language")}
        </label>
        <select
          id={languageId}
          value={i18n.resolvedLanguage}
          onChange={(event) => void i18n.changeLanguage(event.target.value)}
          className={fieldClass}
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
