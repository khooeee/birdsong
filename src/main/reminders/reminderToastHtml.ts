import tokensCss from "../../renderer/features/theme/tokens.css?raw";
import themeCss from "../../renderer/features/theme/theme.css?raw";
import themeLightCss from "../../renderer/features/theme/themeLight.css?raw";
import paletteCss from "../../renderer/features/theme/palette.css?raw";
import type { resolveThemeStyle } from "../../shared/resolveThemeStyle";
import type { ReminderAlert } from "./ReminderAlert";

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * The toast page, styled with the app's own theme tokens. Clicks report back by setting the title to
 * `open` or `dismiss`; there is no preload.
 */
export function reminderToastHtml(alert: ReminderAlert, theme: ReturnType<typeof resolveThemeStyle>): string {
  const head = [alert.title, alert.subtitle].filter(Boolean).map((part) => escapeHtml(part!)).join(" · ");
  const colors = Object.entries(theme.properties).filter(([, value]) => value)
    .map(([property, value]) => `${property}: ${value}`).join("; ");
  return `<!doctype html>
<html data-theme="${theme.appearance}"${theme.personalized ? " data-theme-palette" : ""} style="${escapeHtml(colors)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(alert.title)}</title>
<style>
${tokensCss}
${themeCss}
${themeLightCss}
${paletteCss}
html, body { margin: 0; height: 100%; overflow: hidden; background: transparent; }
body { color: var(--emphasized-text); cursor: pointer; user-select: none; }
.toast { box-sizing: border-box; position: relative; height: 100%; padding: 11px 34px 11px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-1); overflow: hidden; }
.toast::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent); }
.head { font: 600 var(--font-ui-size)/1.35 var(--font-ui); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.body { margin-top: 5px; font: 13px/1.45 var(--font-prose); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; white-space: pre-line; }
.close { position: absolute; top: 6px; right: 6px; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--text); font: 16px/22px var(--font-ui); cursor: pointer; }
.close:hover { background: var(--bg-3); color: var(--emphasized-text); }
</style>
</head>
<body>
<div class="toast">
<div class="head">${head}</div>
<div class="body">${escapeHtml(alert.body)}</div>
<button class="close" aria-label="Dismiss">×</button>
</div>
<script>
document.body.addEventListener("click", () => { document.title = "open"; });
document.querySelector(".close").addEventListener("click", (event) => {
  event.stopPropagation();
  document.title = "dismiss";
});
</script>
</body>
</html>`;
}
