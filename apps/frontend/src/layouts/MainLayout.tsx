import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Outlet } from "react-router";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "../components/buttonStyles";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Brand } from "./Brand";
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
    <div className="flex min-h-screen flex-col md:flex-row">
      {!isDesktop && (
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-rule bg-slate-50 px-2">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={openMenu}
            aria-label={t("layout.openMenu")}
            aria-expanded={isDrawerOpen}
            aria-controls={navId}
            className={buttonStyles.icon}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Brand />
        </header>
      )}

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
          className="fixed inset-0 z-30 bg-black/40 motion-safe:animate-fade-in"
        />
      )}

      <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col px-4 md:px-6">
        <main ref={mainRef} tabIndex={-1} className="flex-1 py-6 focus:outline-none md:py-10">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
