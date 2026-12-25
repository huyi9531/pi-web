import assert from "node:assert/strict";
import test from "node:test";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { interopDefault: true, moduleCache: false, tsconfigPaths: true });
const {
  COMPOSER_PICKER_STATUS_PREFIX,
  isComposerPickerStatusKey,
  parseComposerPicker,
  parseComposerPickers,
} = await jiti.import("./composer-pickers.ts");

const WORKBENCH = {
  label: "工作台",
  value: "coding",
  options: [
    { value: "default", label: "默认", command: "/workbench default" },
    { value: "coding", label: "编程", command: "/workbench coding" },
    { value: "video", label: "视频", command: "/workbench video" },
  ],
};

test("parses a valid composer-picker status", () => {
  assert.equal(COMPOSER_PICKER_STATUS_PREFIX, "composer-picker:");
  assert.equal(isComposerPickerStatusKey("composer-picker:workbench"), true);
  assert.equal(isComposerPickerStatusKey("command:/x"), false);

  const picker = parseComposerPicker("composer-picker:workbench", JSON.stringify(WORKBENCH));
  assert.deepEqual(picker, {
    id: "workbench",
    label: "工作台",
    value: "coding",
    options: WORKBENCH.options,
  });
});

test("tolerates ANSI around the JSON and trims fields", () => {
  const picker = parseComposerPicker(
    "composer-picker:workbench",
    `\x1b[32m${JSON.stringify({ label: " 工作台 ", value: " default ", options: [{ value: " default ", label: " 默认 ", command: " /workbench default " }] })}\x1b[0m`,
  );
  assert.equal(picker?.label, "工作台");
  assert.equal(picker?.value, "default");
  assert.deepEqual(picker?.options, [{ value: "default", label: "默认", command: "/workbench default" }]);
});

test("rejects malformed statuses instead of breaking the composer", () => {
  assert.equal(parseComposerPicker("plain", JSON.stringify(WORKBENCH)), null);
  assert.equal(parseComposerPicker("composer-picker:", JSON.stringify(WORKBENCH)), null);
  assert.equal(parseComposerPicker("composer-picker:workbench", "not json"), null);
  assert.equal(parseComposerPicker("composer-picker:workbench", "null"), null);
  assert.equal(parseComposerPicker("composer-picker:workbench", "[]"), null);
  assert.equal(parseComposerPicker("composer-picker:workbench", JSON.stringify({ value: "default", options: [] })), null);
  assert.equal(parseComposerPicker("composer-picker:workbench", JSON.stringify({ options: WORKBENCH.options })), null);
  // options without a slash command or with a non-slash command are dropped
  const noValid = parseComposerPicker(
    "composer-picker:workbench",
    JSON.stringify({ value: "a", options: [{ value: "a", label: "A", command: "echo hi" }, { value: "b", label: "B" }, { value: "c", label: "C", command: "/ok" }] }),
  );
  assert.deepEqual(noValid?.options, [{ value: "c", label: "C", command: "/ok" }]);
  const allDropped = parseComposerPicker("composer-picker:workbench", JSON.stringify({ value: "a", options: [{ value: "a", label: "A", command: "nope" }] }));
  assert.equal(allDropped, null);
});

test("parseComposerPickers keeps valid pickers in order and skips other statuses", () => {
  const statuses = [
    { key: "plain", text: "hello" },
    { key: "composer-picker:broken", text: "{oops" },
    { key: "composer-picker:workbench", text: JSON.stringify(WORKBENCH) },
    { key: "composer-picker:second", text: JSON.stringify({ value: "x", options: [{ value: "x", label: "X", command: "/x" }] }) },
  ];
  assert.deepEqual(parseComposerPickers(statuses).map((p) => p.id), ["workbench", "second"]);
  assert.deepEqual(parseComposerPickers([]), []);
  assert.deepEqual(parseComposerPickers(null), []);
});
