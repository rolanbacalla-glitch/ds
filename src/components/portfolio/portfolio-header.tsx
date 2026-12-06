"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";

export function PortfolioHeader() {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-4 z-40 mx-auto max-w-6xl px-3 sm:px-6">
      <nav
        aria-label="Primary portfolio navigation"
        className="liquid-glass-regular flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-6"
      >
        <Link
          href="/portfolio"
          className="inline-flex min-h-[40px] min-w-0 items-center gap-2 text-sm font-semibold tracking-tight text-[var(--sys-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2 rounded-full px-1.5 sm:px-2"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sys-primary)] font-mono text-xs font-bold text-[var(--sys-on-primary)]">
            RB
          </span>
          <span className="truncate">Rolan Bacalla</span>
        </Link>

        <div className="hidden items-center gap-1 sm:flex">
          <Link
            href="/portfolio#work"
            className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-medium text-[var(--sys-on-surface-secondary)] transition-colors hover:text-[var(--sys-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2"
          >
            Case Studies
          </Link>
          <Link
            href="/portfolio#archive"
            className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-medium text-[var(--sys-on-surface-secondary)] transition-colors hover:text-[var(--sys-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2"
          >
            Craft Archive
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--sys-on-surface-secondary)] transition-colors hover:text-[var(--sys-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Design System
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--sys-outline-variant)] bg-[var(--sys-surface-low)] text-[var(--sys-on-surface)] transition-colors hover:bg-[var(--sys-surface-high)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2 cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <a
            href="mailto:hello@rolanbacalla.com?subject=Senior%20Product%20%26%20Design%20Systems%20Opportunity"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--sys-primary)] px-3 sm:px-4 text-xs font-semibold text-[var(--sys-on-primary)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2 whitespace-nowrap"
          >
            <span>Connect</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--sys-outline-variant)] bg-[var(--sys-surface-low)] text-[var(--sys-on-surface)] transition-colors hover:bg-[var(--sys-surface-high)] focus-visible:outline-2 focus-visible:outline-[var(--sys-primary)] focus-visible:outline-offset-2 sm:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div
          role="navigation"
          aria-label="Mobile portfolio navigation"
          className="liquid-glass-regular mt-2 flex flex-col gap-1 rounded-2xl p-2 shadow-xl sm:hidden"
        >
          <Link
            href="/portfolio#work"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--sys-on-surface)] hover:bg-[var(--sys-surface-high)]"
          >
            Case Studies
          </Link>
          <Link
            href="/portfolio#archive"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--sys-on-surface)] hover:bg-[var(--sys-surface-high)]"
          >
            Craft Archive
          </Link>
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--sys-primary)] hover:bg-[var(--sys-surface-high)]"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Design System</span>
          </Link>
        </div>
      )}
    </header>
  );
}
