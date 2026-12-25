// Composer toolbar pickers contributed by pi extensions through `ctx.ui.setStatus`.
//
// An extension sets a status whose key starts with `composer-picker:` and whose text is JSON:
//   { "label": "Workbench", "value": "coding",
//     "options": [{ "value": "default", "label": "Default", "command": "/workbench default" }, ...] }
// Pi Web removes those statuses from the status bar and draws a dropdown in the composer toolbar
// (in the "more controls" popup on phones). Choosing an option runs its slash command through the
// composer send path. Invalid entries are ignored so a broken status never breaks the composer.
import { stripAnsi } from "@/lib/ansi";
import type { ExtensionStatusItem } from "@/lib/types";

export const COMPOSER_PICKER_STATUS_PREFIX = "composer-picker:";

export interface ComposerPickerOption {
  value: string;
  label: string;
  /** Slash command sent when the option is chosen (e.g. "/workbench coding"). */
  command: string;
}

export interface ComposerPicker {
  /** Status key suffix after the prefix; stable id for React keys and logs. */
  id: string;
  /** Optional title of the picker, e.g. "工作台". */
  label?: string;
  /** Current value; matched against an option's value. */
  value: string;
  options: ComposerPickerOption[];
}

export function isComposerPickerStatusKey(key: string): boolean {
  return key.startsWith(COMPOSER_PICKER_STATUS_PREFIX);
}

function textField(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function parseComposerPicker(key: string, text: string): ComposerPicker | null {
  if (!isComposerPickerStatusKey(key)) return null;
  const id = key.slice(COMPOSER_PICKER_STATUS_PREFIX.length).trim();
  if (!id) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(stripAnsi(text));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const value = textField(record.value);
  if (!value || !Array.isArray(record.options)) return null;
  const options: ComposerPickerOption[] = [];
  for (const entry of record.options) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const option = entry as Record<string, unknown>;
    const optionValue = textField(option.value);
    const label = textField(option.label);
    const command = textField(option.command);
    if (!optionValue || !label || !command || !command.startsWith("/")) continue;
    options.push({ value: optionValue, label, command });
  }
  if (options.length === 0) return null;
  return { id, label: textField(record.label), value, options };
}

/** All valid picker statuses, in the order the statuses arrive. Invalid entries are dropped. */
export function parseComposerPickers(statuses: readonly ExtensionStatusItem[] | null | undefined): ComposerPicker[] {
  const pickers: ComposerPicker[] = [];
  for (const status of statuses ?? []) {
    if (!isComposerPickerStatusKey(status.key)) continue;
    const picker = parseComposerPicker(status.key, status.text);
    if (picker) pickers.push(picker);
  }
  return pickers;
}
