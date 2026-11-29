import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Outlet } from "react-router";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Footer } from "./Footer";
import { Sidebar } from "./Sidebar";

export function MainLayout() {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const navId = useId();
  const isDrawerOpen = !isDesktop && isMenuOpen;

  function openMenu() {
    flushSync(() => setIsMenuOpen(true));
    firstLinkRef.current?.focus();
  }

  function closeMenu() {
    flushSync(() => setIsMenuOpen(false));
    menuButtonRef.current?.focus();
  }

  function handleNavigate() {
    if (!isDrawerOpen) return;
    flushSync(() => setIsMenuOpen(false));
    mainRef.current?.focus();
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!isDesktop && (
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-gray-400 bg-gray-50 px-2">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={openMenu}
            aria-label={t("layout.openMenu")}
            aria-expanded={isDrawerOpen}
            aria-controls={navId}
            className="rounded-lg p-2 text-gray-900 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Menu aria-hidden="true" />
          </button>
          <span className="font-semibold text-ink">{t("layout.appName")}</span>
        </header>
      )}

      <div className="flex flex-1">
        <Sidebar
          id={navId}
          isDrawer={!isDesktop}
          isOpen={isDesktop || isMenuOpen}
          firstLinkRef={firstLinkRef}
          onClose={closeMenu}
          onNavigate={handleNavigate}
        />
        {isDrawerOpen && (
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 z-30 bg-ink/40 motion-safe:animate-fade-in"
          />
        )}
        <main ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <div className="mx-auto max-w-4xl p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
