import type { ComponentSlug } from "@/lib/component-registry";

export type CatalogCategory =
  | "All"
  | "Actions"
  | "Forms & Inputs"
  | "Feedback"
  | "Overlays"
  | "Navigation"
  | "Data Display"
  | "Disclosure";

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  "All",
  "Actions",
  "Forms & Inputs",
  "Feedback",
  "Overlays",
  "Navigation",
  "Data Display",
  "Disclosure",
];

export interface PropDocRow {
  name: string;
  type: string;
  defaultValue: string;
  required?: boolean;
  description: string;
}

export interface ComponentCatalogItem {
  id: string;
  name: string;
  category: Exclude<CatalogCategory, "All">;
  exports: string[];
  description: string;
  cliCommand: string;
  zLayer: string;
  a11ySummary: string;
  props: PropDocRow[];
  usage: string;
  specSlug?: ComponentSlug;
}

export const COMPONENT_CATALOG: ComponentCatalogItem[] = [
  {
    id: "button",
    name: "Button",
    category: "Actions",
    exports: ["Button", "ButtonProps"],
    description:
      "Shape-morphing action trigger with 40px+ WCAG 2.5.8 hit targets, primary/secondary/ghost/danger variants, and active pill feedback.",
    cliCommand: "npx antigravity-ui add button",
    zLayer: "Z-Level 1",
    a11ySummary: "Native <button>, 2px focus-visible ring, forced-colors border support.",
    specSlug: "button",
    props: [
      {
        name: "variant",
        type: '"primary" | "secondary" | "ghost" | "danger"',
        defaultValue: '"primary"',
        description: "Visual emphasis mapped to Tier-2 semantic action and feedback tokens.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Padding and type scale while enforcing a 40px minimum touch height.",
      },
      {
        name: "type",
        type: '"button" | "submit" | "reset"',
        defaultValue: '"button"',
        description: "HTML button type; defaults to non-submitting for form safety.",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Suppresses pointer interaction and lowers opacity to 50%.",
      },
    ],
    usage: `import { Button } from "@antigravity/ui";

export function Actions() {
  return (
    <div className="flex items-center gap-2">
      <Button variant="primary">Save changes</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="danger">Delete</Button>
    </div>
  );
}`,
  },
  {
    id: "form-field",
    name: "Form Field",
    category: "Forms & Inputs",
    exports: ["FormField", "FormFieldProps"],
    description:
      "Labelled text input with automatic htmlFor association, helper descriptions, and polite aria-live error validation.",
    cliCommand: "npx antigravity-ui add form-field",
    zLayer: "Z-Level 1",
    a11ySummary: "Programmatic aria-describedby, aria-errormessage, 44px minimum height.",
    specSlug: "form-field",
    props: [
      {
        name: "label",
        type: "string",
        defaultValue: "—",
        required: true,
        description: "Visible label programmatically linked to the <input> via useId().",
      },
      {
        name: "helperText",
        type: "string",
        defaultValue: "undefined",
        description: "Persistent guidance linked via aria-describedby.",
      },
      {
        name: "errorText",
        type: "string",
        defaultValue: "undefined",
        description: "Validation error announced politely through an aria-live region.",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Marks the field with aria-required and a visual asterisk.",
      },
    ],
    usage: `import { FormField } from "@antigravity/ui";

export function EmailInput() {
  return (
    <FormField
      label="Work email"
      type="email"
      placeholder="you@studio.com"
      helperText="We only send release notifications."
      required
    />
  );
}`,
  },
  {
    id: "controls",
    name: "Selection & Overlay Controls",
    category: "Forms & Inputs",
    exports: [
      "Checkbox",
      "Switch",
      "Tabs",
      "TabsList",
      "TabsTrigger",
      "TabsContent",
      "Select",
      "Tooltip",
      "Popover",
    ],
    description:
      "Radix-backed accessible input and transient controls sharing uniform focus rings, heights, and surface contrast tokens.",
    cliCommand: "npx antigravity-ui add controls",
    zLayer: "Z-Level 1 / Z-Level 2",
    a11ySummary: "Full WAI-ARIA keyboard roving tabindex, Escape dismissal, and state announcements.",
    props: [
      {
        name: "checked / onCheckedChange",
        type: "boolean / (val: boolean) => void",
        defaultValue: "uncontrolled",
        description: "Controlled state props for Checkbox and Switch primitives.",
      },
      {
        name: "value / onValueChange",
        type: "string / (val: string) => void",
        defaultValue: "uncontrolled",
        description: "Controlled active value for Tabs and Select primitives.",
      },
      {
        name: "sideOffset",
        type: "number",
        defaultValue: "6–8",
        description: "Clearance gap in pixels for TooltipContent and PopoverContent.",
      },
    ],
    usage: `import { Switch, Checkbox, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@antigravity/ui";

export function Preferences() {
  return (
    <div className="flex items-center gap-4">
      <Checkbox aria-label="Enable audit logs" defaultChecked />
      <Switch aria-label="High contrast" />
      <Select defaultValue="en-GB">
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="en-GB">English (UK)</SelectItem>
          <SelectItem value="en-US">English (US)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}`,
  },
  {
    id: "badge-alert",
    name: "Badge & Alert",
    category: "Feedback",
    exports: ["Badge", "Alert", "BadgeProps", "AlertProps"],
    description:
      "Semantic status badges and inline alert banners pairing high-contrast borders, text roles, and ARIA status/alert semantics.",
    cliCommand: "npx antigravity-ui add badge-alert",
    zLayer: "Z-Level 1",
    a11ySummary: 'Uses role="alert" for errors and role="status" for info, success, and warnings.',
    props: [
      {
        name: "tone (Badge)",
        type: '"neutral" | "accent" | "success" | "warning" | "error"',
        defaultValue: '"neutral"',
        description: "Controls foreground and border colour pairings across light and dark themes.",
      },
      {
        name: "tone (Alert)",
        type: '"info" | "success" | "warning" | "error"',
        defaultValue: '"info"',
        description: "Switches visual treatment and live region urgency role.",
      },
      {
        name: "title",
        type: "string",
        defaultValue: "undefined",
        description: "Optional concise heading rendered above alert body copy.",
      },
    ],
    usage: `import { Badge, Alert } from "@antigravity/ui";

export function StatusExamples() {
  return (
    <div className="space-y-3">
      <Badge tone="success">WCAG 2.2 AA</Badge>
      <Alert tone="warning" title="Keep tables solid">
        Avoid backdrop blur behind long scrolling datasets.
      </Alert>
    </div>
  );
}`,
  },
  {
    id: "toast",
    name: "Toast Stack",
    category: "Feedback",
    exports: ["ToastStack", "ToastItem", "ToastTone"],
    description:
      "Non-blocking notification queue on Z-Level 2 frosted glass with tabular timestamps and keyboard dismissal.",
    cliCommand: "npx antigravity-ui add toast",
    zLayer: "Z-Level 2 (Glass)",
    a11ySummary: 'Polite aria-live region with role="alert" reserved for error toasts.',
    props: [
      {
        name: "toasts",
        type: "ToastItem[]",
        defaultValue: "[]",
        required: true,
        description: "Queue of active notification items with id, title, optional description, tone, and timestamp.",
      },
      {
        name: "onDismiss",
        type: "(id: string) => void",
        defaultValue: "—",
        required: true,
        description: "Callback invoked when the user closes an individual notification.",
      },
    ],
    usage: `import { ToastStack } from "@antigravity/ui";

<ToastStack
  toasts={[
    { id: "1", title: "Tokens synced", tone: "success", timestamp: "14:02" }
  ]}
  onDismiss={(id) => console.log("Dismiss", id)}
/>`,
  },
  {
    id: "skeleton-progress",
    name: "Skeleton & Progress Bar",
    category: "Feedback",
    exports: ["Skeleton", "ProgressBar", "SkeletonProps", "ProgressBarProps"],
    description:
      "Recessed loading placeholders and determinate/indeterminate progress bars with tabular percentages and reduced-motion safety.",
    cliCommand: "npx antigravity-ui add skeleton-progress",
    zLayer: "Z-Level 1",
    a11ySummary: 'Skeleton is aria-hidden; ProgressBar exposes role="progressbar" and aria-valuenow.',
    props: [
      {
        name: "rounded (Skeleton)",
        type: '"sm" | "md" | "lg" | "full"',
        defaultValue: '"md"',
        description: "Matches the target content geometry to prevent layout shift.",
      },
      {
        name: "value / max",
        type: "number / number",
        defaultValue: "0 / 100",
        description: "Determinate progress value clamped between 0 and max.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: "undefined",
        description: "Visible label and accessible name for the progress bar.",
      },
      {
        name: "indeterminate",
        type: "boolean",
        defaultValue: "false",
        description: "Switches to an ongoing pulse state when duration is unknown.",
      },
    ],
    usage: `import { Skeleton, ProgressBar } from "@antigravity/ui";

<div className="space-y-3">
  <Skeleton className="h-4 w-2/3" />
  <ProgressBar label="Token compilation" value={76} />
</div>`,
  },
  {
    id: "dialog",
    name: "Dialog",
    category: "Overlays",
    exports: [
      "Dialog",
      "DialogTrigger",
      "DialogClose",
      "DialogContent",
      "DialogTitle",
      "DialogDescription",
    ],
    description:
      "Radix-backed modal dialogue implementing strict focus trapping, Escape dismissal, and trigger focus restoration.",
    cliCommand: "npx antigravity-ui add dialog",
    zLayer: "Z-Level 2 (Overlay)",
    a11ySummary: "FocusScope containment, aria-modal, aria-labelledby, aria-describedby.",
    specSlug: "modal-dialog",
    props: [
      {
        name: "open / onOpenChange",
        type: "boolean / (open: boolean) => void",
        defaultValue: "uncontrolled",
        description: "Controls modal visibility.",
      },
      {
        name: "DialogTitle",
        type: "ReactNode",
        defaultValue: "—",
        required: true,
        description: "Accessible dialogue heading linked via aria-labelledby.",
      },
      {
        name: "DialogDescription",
        type: "ReactNode",
        defaultValue: "—",
        description: "Optional supporting copy linked via aria-describedby.",
      },
    ],
    usage: `import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose, Button } from "@antigravity/ui";

<Dialog>
  <DialogTrigger asChild>
    <Button variant="secondary">Open dialogue</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogTitle>Publish v3.1 tokens?</DialogTitle>
    <DialogDescription>Updates all linked Figma and Tailwind exports.</DialogDescription>
    <div className="mt-5 flex justify-end gap-2">
      <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>
      <DialogClose asChild><Button>Publish</Button></DialogClose>
    </div>
  </DialogContent>
</Dialog>`,
  },
  {
    id: "drawer",
    name: "Drawer",
    category: "Overlays",
    exports: ["Drawer", "DrawerProps"],
    description:
      "Edge-anchored slide-over panel for record inspection, filters, or secondary forms with Escape dismissal.",
    cliCommand: "npx antigravity-ui add drawer",
    zLayer: "Z-Level 2 (Overlay)",
    a11ySummary: 'role="dialog", aria-modal="true", aria-labelledby, 40px close button.',
    props: [
      {
        name: "open / onOpenChange",
        type: "boolean / (open: boolean) => void",
        defaultValue: "—",
        required: true,
        description: "Controls slide-over visibility and dismissal.",
      },
      {
        name: "title",
        type: "string",
        defaultValue: "—",
        required: true,
        description: "Header title linked via aria-labelledby.",
      },
      {
        name: "side",
        type: '"left" | "right"',
        defaultValue: '"right"',
        description: "Viewport edge to anchor the drawer sheet.",
      },
    ],
    usage: `import { Drawer } from "@antigravity/ui";

<Drawer open={open} onOpenChange={setOpen} title="Token details" side="right">
  <p className="text-sm">Inspect contrast pairings and source references.</p>
</Drawer>`,
  },
  {
    id: "command-palette",
    name: "Command Palette",
    category: "Overlays",
    exports: ["CommandPalette", "CommandPaletteProps", "CommandItem"],
    description:
      "Keyboard-driven ⌘K quick switcher on frosted glass supporting live filtering, Arrow key navigation, and shortcut badges.",
    cliCommand: "npx antigravity-ui add command-palette",
    zLayer: "Z-Level 2 (Glass)",
    a11ySummary: "Global Cmd/Ctrl+K binding, listbox/option semantics, Escape dismissal.",
    props: [
      {
        name: "open / onOpenChange",
        type: "boolean / (open: boolean) => void",
        defaultValue: "—",
        required: true,
        description: "Visibility state synced with global ⌘K / Ctrl+K shortcut.",
      },
      {
        name: "items",
        type: "CommandItem[]",
        defaultValue: "[]",
        required: true,
        description: "Searchable actions with id, label, optional group, shortcut, keywords, and onSelect.",
      },
      {
        name: "placeholder",
        type: "string",
        defaultValue: '"Type a command or search…"',
        description: "Input placeholder prompt.",
      },
    ],
    usage: `import { CommandPalette } from "@antigravity/ui";

<CommandPalette
  open={open}
  onOpenChange={setOpen}
  items={[
    { id: "tokens", label: "Jump to Colours & Tokens", shortcut: "G C", onSelect: () => {} }
  ]}
/>`,
  },
  {
    id: "dropdown-menu",
    name: "Dropdown Menu",
    category: "Navigation",
    exports: ["DropdownMenu", "DropdownMenuProps", "DropdownMenuItem"],
    description:
      "Accessible action menu supporting solid tonal or frosted glass surfaces, keyboard traversal, and disabled items.",
    cliCommand: "npx antigravity-ui add dropdown-menu",
    zLayer: "Z-Level 2 (Glass / Solid)",
    a11ySummary: 'aria-haspopup="menu", ArrowUp/Down navigation, outside click & Escape close.',
    props: [
      {
        name: "triggerLabel",
        type: "string",
        defaultValue: "—",
        required: true,
        description: "Text displayed inside the menu trigger button.",
      },
      {
        name: "items",
        type: "DropdownMenuItem[]",
        defaultValue: "[]",
        required: true,
        description: "Menu items with id, label, optional shortcut, disabled, and onSelect.",
      },
      {
        name: "surface",
        type: '"glass" | "solid"',
        defaultValue: '"glass"',
        description: "Chooses Z-Level 2 frosted glass or opaque elevated container.",
      },
    ],
    usage: `import { DropdownMenu } from "@antigravity/ui";

<DropdownMenu
  triggerLabel="Export"
  items={[
    { id: "css", label: "Copy CSS variables", shortcut: "⌘C", onSelect: () => {} },
    { id: "json", label: "Download DTCG JSON", onSelect: () => {} },
  ]}
/>`,
  },
  {
    id: "navigation",
    name: "Breadcrumbs & Pagination",
    category: "Navigation",
    exports: ["Breadcrumbs", "Pagination", "BreadcrumbItem", "PaginationProps"],
    description:
      "Hierarchical location trails and tabular-numeral page controls built with 40px touch targets and semantic landmarks.",
    cliCommand: "npx antigravity-ui add navigation",
    zLayer: "Z-Level 1",
    a11ySummary: 'Uses <nav aria-label="Breadcrumb|Pagination"> and aria-current="page".',
    props: [
      {
        name: "items (Breadcrumbs)",
        type: "BreadcrumbItem[]",
        defaultValue: "[]",
        required: true,
        description: "Ordered path nodes with label and optional href.",
      },
      {
        name: "currentPage / totalPages",
        type: "number / number",
        defaultValue: "—",
        required: true,
        description: "1-indexed page cursor and total available pages.",
      },
      {
        name: "onPageChange",
        type: "(page: number) => void",
        defaultValue: "—",
        required: true,
        description: "Callback invoked when selecting a page, Previous, or Next.",
      },
    ],
    usage: `import { Breadcrumbs, Pagination } from "@antigravity/ui";

<>
  <Breadcrumbs items={[{ label: "Library", href: "#components" }, { label: "Navigation" }]} />
  <Pagination currentPage={2} totalPages={5} onPageChange={(p) => console.log(p)} />
</>`,
  },
  {
    id: "data-table",
    name: "Data Table",
    category: "Data Display",
    exports: ["DataTable", "DataTableProps", "DataTableColumn"],
    description:
      "Sortable, searchable, selectable table rendered on a solid tonal surface with tabular numerals and live row counts.",
    cliCommand: "npx antigravity-ui add data-table",
    zLayer: "Z-Level 1 (Solid)",
    a11ySummary: "Semantic <table>, aria-sort headers, aria-selected rows, polite row count.",
    specSlug: "data-table",
    props: [
      {
        name: "columns",
        type: "DataTableColumn<T>[]",
        defaultValue: "[]",
        required: true,
        description: "Column definitions with key, header, sortable, align, mono, and custom render.",
      },
      {
        name: "rows",
        type: "T[]",
        defaultValue: "[]",
        required: true,
        description: "Array of typed records keyed by a unique string id.",
      },
      {
        name: "searchable / selectable",
        type: "boolean",
        defaultValue: "false",
        description: "Toggles built-in toolbar filtering and multi-row checkboxes.",
      },
      {
        name: "emptyMessage",
        type: "string",
        defaultValue: '"No matching records found."',
        description: "Message displayed when search returns zero rows.",
      },
    ],
    usage: `import { DataTable } from "@antigravity/ui";

<DataTable
  searchable
  selectable
  columns={[
    { key: "token", header: "Token", sortable: true, mono: true },
    { key: "ratio", header: "Contrast", sortable: true, align: "right", mono: true },
  ]}
  rows={[{ id: "1", token: "--sys-primary", ratio: 8.4 }]}
/>`,
  },
  {
    id: "avatar",
    name: "Avatar & Avatar Group",
    category: "Data Display",
    exports: ["Avatar", "AvatarGroup", "AvatarProps", "AvatarGroupProps", "AvatarStatus"],
    description:
      "User identity avatars with automatic initials fallback, semantic presence indicators, and stacked overflow counters.",
    cliCommand: "npx antigravity-ui add avatar",
    zLayer: "Z-Level 1",
    a11ySummary: "Meaningful alt labels, initials fallback on image error, status aria-label.",
    props: [
      {
        name: "alt",
        type: "string",
        defaultValue: "—",
        required: true,
        description: "Accessible name used for image alt text and automatic initials fallback.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "32px, 40px, or 48px circular frame dimensions.",
      },
      {
        name: "status",
        type: '"online" | "busy" | "away" | "offline"',
        defaultValue: "undefined",
        description: "Optional semantic status dot anchored to the bottom-right edge.",
      },
      {
        name: "max (AvatarGroup)",
        type: "number",
        defaultValue: "4",
        description: "Maximum visible avatars before collapsing the remainder into +N.",
      },
    ],
    usage: `import { Avatar, AvatarGroup } from "@antigravity/ui";

<AvatarGroup
  max={3}
  avatars={[
    { alt: "Rolan Bacalla", status: "online" },
    { alt: "Alex Morgan", status: "away" },
    { alt: "Sam Patel" },
    { alt: "Maya Chen" },
  ]}
/>`,
  },
  {
    id: "accordion",
    name: "Accordion",
    category: "Disclosure",
    exports: ["Accordion", "AccordionProps", "AccordionItemData"],
    description:
      "Progressive disclosure panel list on a solid tonal surface with WAI-ARIA expanded and controls bindings.",
    cliCommand: "npx antigravity-ui add accordion",
    zLayer: "Z-Level 1",
    a11ySummary: '44px trigger hit targets, aria-expanded, aria-controls, and role="region" panels.',
    props: [
      {
        name: "items",
        type: "AccordionItemData[]",
        defaultValue: "[]",
        required: true,
        description: "List of disclosure entries with id, title, and content.",
      },
      {
        name: "defaultOpenId",
        type: "string",
        defaultValue: "undefined",
        description: "Optional entry id expanded on initial mount.",
      },
    ],
    usage: `import { Accordion } from "@antigravity/ui";

<Accordion
  defaultOpenId="tokens"
  items={[
    { id: "tokens", title: "How do OKLCH presets work?", content: "Changing the seed hue regenerates every scale in real time." },
  ]}
/>`,
  },
];
