"use client";

import * as React from "react";
import { cn, FOCUS_RING_CLASSES } from "./utils";

export interface DataTableColumn<T> {
  key: keyof T & string;
  header: string;
  sortable?: boolean;
  align?: "left" | "right";
  mono?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

export interface DataTableProps<T extends { id: string }> {
  columns: DataTableColumn<T>[];
  rows: T[];
  caption?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKeys?: Array<keyof T & string>;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  emptyMessage?: string;
  className?: string;
}

type SortDirection = "asc" | "desc";

/**
 * Antigravity v3.0 Data Table
 * Sortable, searchable, selectable semantic table on a solid Z-Level 1 tonal surface
 * with aria-sort column headers, aria-selected rows, and tabular-nums alignment.
 */
export function DataTable<T extends { id: string }>({
  columns,
  rows,
  caption,
  searchable = false,
  searchPlaceholder = "Filter records…",
  searchKeys,
  selectable = false,
  selectedIds,
  onSelectionChange,
  emptyMessage = "No matching records found.",
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const [sortKey, setSortKey] = React.useState<(keyof T & string) | null>(null);
  const [sortDir, setSortDir] = React.useState<SortDirection>("asc");
  const [internalSelected, setInternalSelected] = React.useState<string[]>([]);

  const selected = selectedIds ?? internalSelected;
  const setSelected = React.useCallback(
    (next: string[]) => {
      if (onSelectionChange) {
        onSelectionChange(next);
      } else {
        setInternalSelected(next);
      }
    },
    [onSelectionChange]
  );

  const filteredRows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const keys = searchKeys ?? columns.map((c) => c.key);
    if (!q) return rows;
    return rows.filter((row) =>
      keys.some((k) => {
        const v = row[k];
        return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
      })
    );
  }, [rows, query, searchKeys, columns]);

  const sortedRows = React.useMemo(() => {
    if (!sortKey) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      const as = String(av ?? "");
      const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
  }, [filteredRows, sortKey, sortDir]);

  const toggleSort = (key: keyof T & string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const allVisibleSelected =
    sortedRows.length > 0 && sortedRows.every((r) => selected.includes(r.id));

  const toggleAll = () => {
    if (allVisibleSelected) {
      setSelected(selected.filter((id) => !sortedRows.some((r) => r.id === id)));
    } else {
      const next = new Set(selected);
      sortedRows.forEach((r) => next.add(r.id));
      setSelected(Array.from(next));
    }
  };

  const toggleRow = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((item) => item !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg,16px)] border border-[var(--sys-color-border-default)] bg-[var(--sys-color-surface-low)] overflow-hidden",
        className
      )}
    >
      {(searchable || selectable) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sys-color-border-default)] px-4 py-3">
          {searchable ? (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className={cn(
                "min-h-[40px] w-full max-w-xs rounded-[var(--radius-md,12px)] border border-[var(--sys-color-border-default)]",
                "bg-[var(--sys-color-surface-lowest)] px-3 text-xs text-[var(--sys-color-text-primary)] placeholder:text-[var(--sys-color-text-muted)]",
                FOCUS_RING_CLASSES
              )}
            />
          ) : (
            <div />
          )}
          <span
            aria-live="polite"
            className="text-xs font-mono tabular-nums text-[var(--sys-color-text-muted)]"
          >
            {selectable ? `${selected.length} selected · ` : ""}
            {sortedRows.length} {sortedRows.length === 1 ? "row" : "rows"}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="border-b border-[var(--sys-color-border-default)] bg-[var(--sys-color-surface-container)]">
            <tr>
              {selectable && (
                <th scope="col" className="w-11 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAll}
                    aria-label="Select all visible rows"
                    className={cn("h-4 w-4 cursor-pointer accent-[var(--sys-color-action-primary)]", FOCUS_RING_CLASSES)}
                  />
                </th>
              )}
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const ariaSort = col.sortable
                  ? isSorted
                    ? sortDir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                  : undefined;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      "px-4 py-3 text-[11px] font-semibold text-[var(--sys-color-text-muted)] whitespace-nowrap",
                      col.align === "right" && "text-right"
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-[var(--sys-color-text-primary)] cursor-pointer",
                          col.align === "right" && "flex-row-reverse",
                          FOCUS_RING_CLASSES
                        )}
                      >
                        <span>{col.header}</span>
                        <span aria-hidden="true" className="font-mono text-[10px]">
                          {isSorted ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sys-color-border-default)]">
            {sortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-4 py-8 text-center text-xs text-[var(--sys-color-text-muted)]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedRows.map((row) => {
                const isSelected = selected.includes(row.id);
                return (
                  <tr
                    key={row.id}
                    aria-selected={selectable ? isSelected : undefined}
                    className={cn(
                      "transition-colors hover:bg-[var(--sys-color-surface-high)]",
                      isSelected && "bg-[var(--sys-color-bg-action-primary-subtle)]"
                    )}
                  >
                    {selectable && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(row.id)}
                          aria-label={`Select row ${row.id}`}
                          className={cn("h-4 w-4 cursor-pointer accent-[var(--sys-color-action-primary)]", FOCUS_RING_CLASSES)}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "px-4 py-3 text-[var(--sys-color-text-primary)] whitespace-nowrap",
                          col.mono && "font-mono tabular-nums",
                          col.align === "right" && "text-right"
                        )}
                      >
                        {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
