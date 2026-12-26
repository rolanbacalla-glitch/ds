import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import {
  Button,
  FormField,
  Badge,
  Alert,
  CommandPalette,
  DropdownMenu,
  ToastStack,
  Drawer,
  Accordion,
  Skeleton,
  ProgressBar,
  Avatar,
  AvatarGroup,
  Pagination,
  Breadcrumbs,
  DataTable,
} from "../index";

describe("@antigravity/ui primitives", () => {
  it("renders Button with accessible role and default type='button'", () => {
    const { getByRole } = render(<Button>Publish Token</Button>);
    const btn = getByRole("button", { name: "Publish Token" });
    expect(btn).toBeTruthy();
    expect(btn.getAttribute("type")).toBe("button");
  });

  it("wires FormField label, aria-invalid, and aria-describedby cleanly", () => {
    const { getByLabelText, getByText } = render(
      <FormField
        label="Seed Hue"
        helperText="Enter a value between 0 and 360"
        errorText="Hue must be numeric"
        required
      />
    );
    const input = getByLabelText(/Seed Hue/i);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toContain("-helper");
    expect(input.getAttribute("aria-describedby")).toContain("-error");
    expect(getByText("Hue must be numeric").getAttribute("aria-live")).toBe("polite");
  });

  it("renders Badge and Alert with semantic ARIA roles", () => {
    const { getByText, getByRole } = render(
      <>
        <Badge tone="success">AAA Pass</Badge>
        <Alert tone="error" title="Validation Failed">
          Contrast ratio below 4.5:1
        </Alert>
      </>
    );
    expect(getByText("AAA Pass")).toBeTruthy();
    expect(getByRole("alert").textContent).toContain("Contrast ratio below 4.5:1");
  });

  it("renders v3.0 CommandPalette, DropdownMenu, ToastStack, Drawer, and Accordion with ARIA roles", () => {
    const { getByRole, getByText } = render(
      <>
        <CommandPalette
          open={true}
          onOpenChange={() => {}}
          items={[{ id: "export", label: "Export Tokens", shortcut: "⌘E", onSelect: () => {} }]}
        />
        <DropdownMenu
          triggerLabel="Actions"
          items={[{ id: "copy", label: "Copy CSS", onSelect: () => {} }]}
        />
        <ToastStack
          toasts={[{ id: "t1", title: "Tokens Compiled", tone: "success", timestamp: "08:00" }]}
          onDismiss={() => {}}
        />
        <Drawer open={true} onOpenChange={() => {}} title="Token Inspector">
          <p>Drawer body</p>
        </Drawer>
        <Accordion
          defaultOpenId="a1"
          items={[{ id: "a1", title: "OKLCH Math", content: "Locked lightness curve." }]}
        />
      </>
    );
    expect(getByText("Export Tokens")).toBeTruthy();
    expect(getByRole("button", { name: "Actions" })).toBeTruthy();
    expect(getByRole("status").textContent).toContain("Tokens Compiled");
    expect(getByText("Token Inspector")).toBeTruthy();
    expect(getByText("Locked lightness curve.")).toBeTruthy();
  });

  it("renders v3.0 Skeleton, ProgressBar, Avatar/AvatarGroup, Pagination, and Breadcrumbs", () => {
    const { getByRole, getByText } = render(
      <>
        <Skeleton className="h-6 w-24" />
        <ProgressBar value={72} label="Token Compilation" />
        <Avatar alt="Rolan Bacalla" status="online" />
        <AvatarGroup
          max={2}
          avatars={[
            { alt: "Alice Smith" },
            { alt: "Bob Jones" },
            { alt: "Carol White" },
          ]}
        />
        <Pagination currentPage={2} totalPages={3} onPageChange={() => {}} />
        <Breadcrumbs
          items={[
            { label: "Components", href: "/components" },
            { label: "Pagination" },
          ]}
        />
      </>
    );
    expect(getByRole("progressbar").getAttribute("aria-valuenow")).toBe("72");
    expect(getByText("72%")).toBeTruthy();
    expect(getByText("RB")).toBeTruthy();
    expect(getByText("+1")).toBeTruthy();
    expect(getByRole("navigation", { name: "Pagination" })).toBeTruthy();
    expect(getByRole("navigation", { name: "Breadcrumb" })).toBeTruthy();
  });

  it("renders DataTable with search filtering, aria-sort toggling, and row selection", () => {
    const rows = [
      { id: "r1", token: "--sys-primary", ratio: 8.4 },
      { id: "r2", token: "--sys-surface", ratio: 14.2 },
    ];
    const { getByRole, getByLabelText, queryByText, getByText } = render(
      <DataTable
        searchable
        selectable
        searchPlaceholder="Filter tokens"
        columns={[
          { key: "token", header: "Token", sortable: true },
          { key: "ratio", header: "Ratio", sortable: true },
        ]}
        rows={rows}
      />
    );

    const sortBtn = getByRole("button", { name: /Ratio/i });
    fireEvent.click(sortBtn);
    expect(sortBtn.closest("th")?.getAttribute("aria-sort")).toBe("ascending");
    fireEvent.click(sortBtn);
    expect(sortBtn.closest("th")?.getAttribute("aria-sort")).toBe("descending");

    fireEvent.click(getByLabelText("Select row r1"));
    expect(getByText(/1 selected/i)).toBeTruthy();

    fireEvent.change(getByLabelText("Filter tokens"), { target: { value: "primary" } });
    expect(getByText("--sys-primary")).toBeTruthy();
    expect(queryByText("--sys-surface")).toBeNull();
  });
});
