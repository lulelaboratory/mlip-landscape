"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Menu, X } from "lucide-react";
import { MobileFeedbackLinks } from "@/components/FeedbackButton";
import ThemeToggle from "@/components/ThemeToggle";

type NavLink = { href: string; label: string; primary?: boolean };

const LINKS: NavLink[] = [
  { href: "/", label: "Explore", primary: true },
  { href: "/models", label: "Models", primary: true },
  { href: "/stats", label: "Statistics" },
  { href: "/compare", label: "Compare", primary: true },
  { href: "/learn", label: "Learn MLIPs" },
  { href: "/cite", label: "Cite" },
  { href: "/contributors", label: "Contributors" },
  { href: "/contribute", label: "Contribute" },
  { href: "/policy", label: "Policy" },
];

export default function TopNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header
      // Keep the menu above the canvas filters but below the model drawer.
      className="shrink-0 relative z-30 h-14 md:h-auto bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-slate-950/50"
      // Honour the safe-area inset on landscape iPhone so the nav doesn't
      // hide behind the notch. Insets are 0 on desktops, so this is a
      // no-op on PCs and a fix on phones.
      style={{
        paddingLeft: "env(safe-area-inset-left, 0)",
        paddingRight: "env(safe-area-inset-right, 0)",
      }}
    >
      <div className="h-full md:h-auto px-2 sm:px-6 md:py-3 flex items-center justify-between gap-1 sm:gap-3">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 sm:gap-3 w-11 h-11 min-[460px]:w-auto md:h-auto shrink-0 group"
          aria-label="MLIP Hub home"
        >
          <div className="bg-blue-600 text-white p-2 rounded-lg shadow-lg shadow-blue-200 dark:shadow-blue-900/40 group-hover:bg-blue-700 transition shrink-0">
            <Layers size={20} />
          </div>
          <div className="hidden min-[460px]:block leading-tight">
            <div className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 truncate">
              MLIP Hub
            </div>
            <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
              <span className="xl:hidden">Interatomic Potential Explorer</span>
              <span className="hidden xl:inline">Machine Learning Interatomic Potentials</span>
            </div>
          </div>
        </Link>

        <nav aria-label="Primary" className="flex flex-1 lg:flex-none items-center justify-center xl:gap-1 text-sm">
          {LINKS.map(({ href, label, primary }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`${primary ? "flex" : "hidden lg:flex"} items-center justify-center px-1 xl:px-3 py-2 rounded-md transition
                text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100
                max-lg:flex-auto max-lg:max-w-28 max-lg:min-h-11 max-lg:font-semibold
                max-lg:aria-[current=page]:bg-blue-50 max-lg:aria-[current=page]:text-blue-700
                dark:max-lg:aria-[current=page]:bg-blue-950 dark:max-lg:aria-[current=page]:text-blue-300`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            ref={triggerRef}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div
            id="site-menu"
            className={`${open ? "" : "max-lg:hidden"} max-lg:absolute max-lg:right-0 max-lg:top-full max-lg:mt-2 max-lg:w-64
              max-lg:max-h-[calc(100dvh-6rem-env(safe-area-inset-bottom,0px))] max-lg:overflow-y-auto max-lg:overscroll-contain
              max-lg:rounded-xl max-lg:border max-lg:border-slate-200 max-lg:bg-white max-lg:p-2 max-lg:shadow-lg
              dark:max-lg:border-slate-700 dark:max-lg:bg-slate-900`}
          >
            <div className="flex items-center justify-between max-lg:pl-3 max-lg:pr-1">
              <span className="lg:hidden font-bold text-slate-900 dark:text-slate-100">MLIP Hub</span>
              <div className="max-lg:*:size-11">
                <ThemeToggle />
              </div>
            </div>
            {open && (
              <nav aria-label="More" className="lg:hidden mt-1 text-sm text-slate-700 dark:text-slate-200">
                <Link
                  href="/alternatives"
                  aria-current={pathname === "/alternatives" ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-100 dark:hover:bg-slate-800 aria-[current=page]:font-bold"
                >
                  MLIP alternatives
                </Link>
                {LINKS.filter(({ primary }) => !primary).map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    aria-current={pathname === href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-100 dark:hover:bg-slate-800 aria-[current=page]:font-bold"
                  >
                    {label}
                  </Link>
                ))}
                <MobileFeedbackLinks onSelect={() => setOpen(false)} />
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
