import assert from "node:assert/strict";
import test from "node:test";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
  jsx: { runtime: "automatic" },
  tsconfigPaths: true,
});
const React = await jiti.import("react");
const { renderToStaticMarkup } = await jiti.import("react-dom/server");
const { ComposerPickerButton } = await jiti.import("./ComposerPickerButton.tsx");

const PICKER = {
  id: "workbench",
  label: "工作台",
  value: "coding",
  options: [
    { value: "default", label: "默认", command: "/workbench default" },
    { value: "coding", label: "编程", command: "/workbench coding" },
    { value: "video", label: "视频", command: "/workbench video" },
  ],
};

function render(extra = {}) {
  return renderToStaticMarkup(
    React.createElement(ComposerPickerButton, {
      picker: PICKER,
      isMobile: false,
      controlSize: 32,
      onSelect() {},
      ...extra,
    }),
  );
}

test("renders the current option label as a listbox button with the picker title", () => {
  const html = render();
  assert.match(html, /aria-haspopup="listbox"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /title="工作台: 编程"/);
  assert.match(html, />编程</);
  // The dropdown is closed until clicked, so other options are not rendered.
  assert.doesNotMatch(html, />默认</);
  assert.doesNotMatch(html, />视频</);
});

test("disabled picker is disabled and dimmed", () => {
  const html = render({ disabled: true });
  assert.match(html, /<button[^>]*disabled/);
  assert.match(html, /opacity:0\.5/);
});

test("falls back to the first option when the value matches none", () => {
  const html = render({ picker: { ...PICKER, value: "unknown" } });
  assert.match(html, /title="工作台: 默认"/);
});

test("mobile renders the same control without mobile-only text loss", () => {
  const html = render({ isMobile: true, controlSize: 44 });
  assert.match(html, />编程</);
  assert.match(html, /height:44px/);
});
