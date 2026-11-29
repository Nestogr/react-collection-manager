import type { KeyboardEvent, Ref } from "react";
import { Folder, House, ListChecks, type LucideIcon, Package, X } from "lucide-react";
import { NavLink } from "react-router";

export interface SidebarLink {
  label: string;
  path: string;
  icon: LucideIcon;
}

const routes: SidebarLink[] = [
  { label: "Home", path: "/", icon: House },
  { label: "Categories", path: "/categories", icon: Folder },
  { label: "Attributes", path: "/attributes", icon: ListChecks },
  { label: "Items", path: "/items", icon: Package },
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
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isDrawer && event.key === "Escape") onClose();
  }

  return (
    <nav
      id={id}
      aria-label="Main"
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
            aria-label="Close menu"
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
            {link.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
