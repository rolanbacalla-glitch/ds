import * as React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import { SEED_PRESETS } from "@/lib/tokens";
import { UsabilityChecksSection } from "@/components/workbench/usability-checks-section";
import { ExportCompilerSection } from "@/components/workbench/export-compiler-section";

const mockShowToast = vi.fn();
const mockOpenAuthModal = vi.fn();
const mockOpenAdminConsole = vi.fn();
const mockLogAuditEvent = vi.fn().mockResolvedValue(undefined);

type MockAuthState = {
  user: { uid: string; email: string; emailVerified: boolean } | null;
  isAdmin: boolean;
  canExport: boolean;
  myAccessRequest: { status: "pending" | "approved" | "rejected" } | null;
  openAuthModal: typeof mockOpenAuthModal;
  openAdminConsole: typeof mockOpenAdminConsole;
  logAuditEvent: typeof mockLogAuditEvent;
};

let authState: MockAuthState = {
  user: null,
  isAdmin: false,
  canExport: false,
  myAccessRequest: null,
  openAuthModal: mockOpenAuthModal,
  openAdminConsole: mockOpenAdminConsole,
  logAuditEvent: mockLogAuditEvent,
};

vi.mock("@/components/ui/toast-provider", () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => authState,
}));

beforeEach(() => {
  vi.clearAllMocks();

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
});

describe("UsabilityChecksSection live contrast & tabs", () => {
  it("renders all 11 live contrast pairs, interactive checker, and switches tabs cleanly", () => {
    const { getByText, getByRole, getAllByRole } = render(
      <UsabilityChecksSection theme="dark" seed={SEED_PRESETS[0]} />
    );

    expect(getByText(/Live Dual-Polarity Contrast Audit Matrix/i)).toBeTruthy();
    expect(getByText(/11\/11/)).toBeTruthy();
    expect(getByText(/Interactive Token Contrast Checker/i)).toBeTruthy();

    // Swap foreground/background tokens in the interactive contrast checker
    const swapBtn = getByRole("button", { name: /Swap Pair/i });
    fireEvent.click(swapBtn);

    // Switch to Usability Guidelines tab and verify Do / Don't cards mount
    const guidelinesTab = getByRole("tab", { name: /Usability Guidelines/i });
    fireEvent.click(guidelinesTab);
    expect(getByText(/Minimum Touch & Pointer Hit Targets/i)).toBeTruthy();

    // Switch to Compatibility tab
    const compatTab = getByRole("tab", { name: /Browser & Platform Compatibility/i });
    fireEvent.click(compatTab);
    expect(getByText(/Live Browser Capability Detection/i)).toBeTruthy();
    expect(getAllByRole("columnheader").length).toBeGreaterThanOrEqual(4);
  });
});

describe("ExportCompilerSection tiered access model & developer support", () => {
  it("shows locked bundle state plus open Developer Quick-Start & Changelog for guests", () => {
    authState = {
      ...authState,
      user: null,
      isAdmin: false,
      canExport: false,
      myAccessRequest: null,
    };

    const { getByText, queryByText } = render(
      <ExportCompilerSection seed={SEED_PRESETS[0]} />
    );

    expect(getByText(/Sign In \/ Request Access/i)).toBeTruthy();
    expect(queryByText(/Member Starter Preview/i)).toBeNull();
    expect(getByText(/Developer Quick-Start Guide/i)).toBeTruthy();
    expect(getByText(/Release Notes & Changelog/i)).toBeTruthy();
    expect(getByText(/Developer Support & Feedback/i)).toBeTruthy();
  });

  it("unlocks the Member Starter Preview CSS card for verified signed-in members", () => {
    authState = {
      ...authState,
      user: { uid: "u-1", email: "member@example.com", emailVerified: true },
      isAdmin: false,
      canExport: false,
      myAccessRequest: null,
    };

    const { getByText, getByRole } = render(
      <ExportCompilerSection seed={SEED_PRESETS[0]} />
    );

    expect(getByText(/Member Starter Preview — Live OKLCH Seed CSS/i)).toBeTruthy();
    expect(getByRole("button", { name: /Copy Starter CSS/i })).toBeTruthy();
  });

  it("exposes direct Copy and Download controls for approved reviewers", () => {
    authState = {
      ...authState,
      user: { uid: "u-2", email: "reviewer@example.com", emailVerified: true },
      isAdmin: false,
      canExport: true,
      myAccessRequest: { status: "approved" },
    };

    const { getByText, getByRole, queryByText } = render(
      <ExportCompilerSection seed={SEED_PRESETS[0]} />
    );

    expect(getByText(/Approved Export Access/i)).toBeTruthy();
    expect(queryByText(/Member Starter Preview/i)).toBeNull();
    expect(getByRole("button", { name: /^Download$/i })).toBeTruthy();
  });
});
