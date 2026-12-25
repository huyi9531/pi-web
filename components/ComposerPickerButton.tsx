"use client";

import { useEffect, useRef, useState } from "react";
import type { ComposerPicker, ComposerPickerOption } from "@/lib/composer-pickers";
import { SelectorRow } from "./SelectorRow";

/**
 * A composer-toolbar dropdown fed by an extension's `composer-picker:` status.
 * Sits among the reasoning / tool-preset controls on desktop and inside the
 * "more controls" popup on phones. Choosing an option hands its slash command
 * to the composer's send path.
 */
export function ComposerPickerButton({
  picker,
  isMobile,
  controlSize,
  disabled = false,
  onSelect,
}: {
  picker: ComposerPicker;
  isMobile: boolean;
  controlSize: number;
  disabled?: boolean;
  onSelect: (option: ComposerPickerOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const current = picker.options.find((option) => option.value === picker.value) ?? picker.options[0];
  const title = picker.label ? `${picker.label}: ${current.label}` : current.label;

  return (
    <div ref={rootRef} style={{ position: isMobile ? "static" : "relative" }}>
      <button
        type="button"
        onClick={() => {
          if (!disabled) setOpen((value) => !value);
        }}
        disabled={disabled}
        title={title}
        aria-label={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
          padding: isMobile ? "0 10px" : "8px 12px",
          width: isMobile ? "auto" : undefined,
          height: controlSize,
          background: open ? "var(--bg-hover)" : "none",
          border: "none",
          borderRadius: 9,
          color: "var(--text-muted)",
          cursor: disabled ? "not-allowed" : "pointer",
          fontSize: 12,
          opacity: disabled ? 0.5 : 1,
        }}
        onMouseEnter={(event) => {
          if (disabled) return;
          event.currentTarget.style.background = "var(--bg-hover)";
          event.currentTarget.style.color = "var(--text)";
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background = open ? "var(--bg-hover)" : "none";
          event.currentTarget.style.color = "var(--text-muted)";
        }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
        <span style={{ whiteSpace: "nowrap" }}>{current.label}</span>
      </button>
      {open && (
        <div
          className="motion-open-up"
          role="listbox"
          aria-label={picker.label ?? picker.id}
          style={{
            position: "absolute",
            bottom: "calc(100% + 6px)",
            ...(isMobile ? { left: 0 } : { right: 0 }),
            zIndex: 100,
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            boxShadow: "0 -4px 16px rgba(0,0,0,0.10)",
            overflow: "hidden",
            minWidth: 140,
          }}
        >
          {picker.label && (
            <div style={{ padding: "6px 12px 4px", fontSize: 11, color: "var(--text-dim)", whiteSpace: "nowrap" }}>
              {picker.label}
            </div>
          )}
          {picker.options.map((option) => (
            <SelectorRow
              key={option.value}
              active={option.value === picker.value}
              onSelect={() => {
                setOpen(false);
                if (option.value !== picker.value) onSelect(option);
              }}
            >
              <span style={{ flex: 1 }}>{option.label}</span>
            </SelectorRow>
          ))}
        </div>
      )}
    </div>
  );
}
