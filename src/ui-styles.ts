/**
 * Styles for the Velarvia UI kit. One stylesheet serves first-party apps in
 * the dashboard (where it inherits the dashboard's tokens) and sandboxed app
 * frames (where it uses its own neutral values). Classes start with vx-.
 */
export const uiStyles = `
.vx-root, .vx-app {
  --vx-bg: var(--saas-background, light-dark(#f6f6f6, #171717));
  --vx-fg: var(--saas-foreground, light-dark(#191919, #f4f4f4));
  --vx-card: var(--saas-card, light-dark(#ffffff, #202020));
  --vx-muted: var(--saas-muted, light-dark(#f1f1f1, #242424));
  --vx-muted-fg: var(--saas-muted-foreground, light-dark(#626262, #aaaaaa));
  --vx-border: var(--saas-border, light-dark(#e4e4e4, #303030));
  --vx-input: var(--saas-input, light-dark(#878787, #787878));
  --vx-primary: var(--saas-primary, light-dark(#171717, #f5f5f5));
  --vx-primary-fg: var(--saas-primary-foreground, light-dark(#ffffff, #151515));
  --vx-selected: var(--saas-selected, light-dark(#ededed, #2b2b2b));
  --vx-danger: var(--saas-danger, light-dark(#b42332, #ff9aa4));
  --vx-success: var(--saas-success, light-dark(#18734a, #7ad7a6));
  --vx-warning: var(--saas-warning, light-dark(#805514, #edc675));
  --vx-accent: var(--saas-chart-blue, light-dark(#245bb3, #91b5ff));
  --vx-radius: 12px;
  --vx-radius-control: 8px;
  color: var(--vx-fg);
  font: 14px/1.5 Geist, system-ui, -apple-system, "Segoe UI", sans-serif;
}
.vx-root { color-scheme: light dark; margin: 0; padding: 0; background: transparent; }
.vx-root[data-theme="light"], [data-theme="light"] .vx-root { color-scheme: light; }
.vx-root[data-theme="dark"], [data-theme="dark"] .vx-root { color-scheme: dark; }
.vx-app *, .vx-root * { box-sizing: border-box; }
.vx-page { display: grid; gap: 20px; }
.vx-page-header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; }
.vx-page-header h1 { margin: 0; font: 650 22px/1.25 Manrope, Geist, system-ui, sans-serif; letter-spacing: -0.03em; }
.vx-page-header p { margin: 4px 0 0; color: var(--vx-muted-fg); max-width: 64ch; }
.vx-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.vx-card { background: var(--vx-card); border: 1px solid var(--vx-border); border-radius: var(--vx-radius); padding: 20px; display: grid; gap: 14px; min-width: 0; }
.vx-card > header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.vx-card h2, .vx-card h3 { margin: 0; font-size: 15px; font-weight: 650; }
.vx-card > header p { margin: 2px 0 0; color: var(--vx-muted-fg); font-size: 13px; }
.vx-stack { display: grid; gap: var(--vx-gap, 12px); }
.vx-inline { display: flex; flex-wrap: wrap; gap: var(--vx-gap, 8px); align-items: center; }
.vx-grid { display: grid; gap: var(--vx-gap, 16px); grid-template-columns: repeat(auto-fit, minmax(var(--vx-min, 220px), 1fr)); }
.vx-split { display: grid; gap: 20px; grid-template-columns: minmax(0, 1fr) minmax(260px, 340px); align-items: start; }
@media (max-width: 860px) { .vx-split { grid-template-columns: 1fr; } }
.vx-text-muted { color: var(--vx-muted-fg); }
.vx-text-small { font-size: 12px; }
.vx-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }
.vx-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 6px 14px; border-radius: var(--vx-radius-control); border: 1px solid var(--vx-border); background: var(--vx-card); color: var(--vx-fg); font: inherit; font-weight: 550; cursor: pointer; text-decoration: none; white-space: nowrap; }
.vx-button:hover { background: var(--vx-muted); }
.vx-button:focus-visible, .vx-field input:focus-visible, .vx-field select:focus-visible, .vx-field textarea:focus-visible, .vx-tabs button:focus-visible, .vx-check input:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
.vx-button[data-variant="primary"] { background: var(--vx-primary); color: var(--vx-primary-fg); border-color: var(--vx-primary); }
.vx-button[data-variant="primary"]:hover { opacity: .88; }
.vx-button[data-variant="critical"] { color: var(--vx-danger); }
.vx-button[data-variant="plain"] { border-color: transparent; background: transparent; padding-inline: 8px; }
.vx-button[data-size="small"] { min-height: 30px; padding: 3px 10px; font-size: 13px; }
.vx-button:disabled, .vx-button[aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
.vx-field { display: grid; gap: 5px; font-size: 13px; font-weight: 500; min-width: 0; }
.vx-field > span small { font-weight: 400; color: var(--vx-muted-fg); }
.vx-field input, .vx-field select, .vx-field textarea { width: 100%; min-height: 38px; padding: 7px 10px; border: 1px solid var(--vx-border); border-radius: 7px; background: var(--vx-card); color: var(--vx-fg); font: inherit; font-weight: 400; }
.vx-field textarea { min-height: 90px; resize: vertical; }
.vx-field [aria-invalid="true"] { border-color: var(--vx-danger); }
.vx-field .vx-help { font-weight: 400; color: var(--vx-muted-fg); font-size: 12px; }
.vx-field .vx-error { font-weight: 450; color: var(--vx-danger); font-size: 12px; }
.vx-check { display: inline-flex; gap: 8px; align-items: center; font-size: 13.5px; cursor: pointer; }
.vx-check input { width: 16px; height: 16px; accent-color: var(--vx-primary); }
.vx-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 550; background: var(--vx-muted); color: var(--vx-fg); white-space: nowrap; }
.vx-badge[data-tone="success"] { color: var(--vx-success); background: color-mix(in srgb, var(--vx-success) 12%, transparent); }
.vx-badge[data-tone="warning"] { color: var(--vx-warning); background: color-mix(in srgb, var(--vx-warning) 14%, transparent); }
.vx-badge[data-tone="critical"] { color: var(--vx-danger); background: color-mix(in srgb, var(--vx-danger) 12%, transparent); }
.vx-badge[data-tone="info"] { color: var(--vx-accent); background: color-mix(in srgb, var(--vx-accent) 12%, transparent); }
.vx-banner { display: grid; gap: 4px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--vx-border); background: var(--vx-muted); }
.vx-banner strong { font-weight: 650; }
.vx-banner p { margin: 0; }
.vx-banner[data-tone="critical"] { border-color: color-mix(in srgb, var(--vx-danger) 40%, transparent); background: color-mix(in srgb, var(--vx-danger) 8%, var(--vx-card)); }
.vx-banner[data-tone="warning"] { border-color: color-mix(in srgb, var(--vx-warning) 40%, transparent); background: color-mix(in srgb, var(--vx-warning) 9%, var(--vx-card)); }
.vx-banner[data-tone="success"] { border-color: color-mix(in srgb, var(--vx-success) 40%, transparent); background: color-mix(in srgb, var(--vx-success) 8%, var(--vx-card)); }
.vx-stat { display: grid; gap: 2px; padding: 14px 16px; border: 1px solid var(--vx-border); border-radius: var(--vx-radius); background: var(--vx-card); min-width: 0; }
.vx-stat dt { font-size: 12px; color: var(--vx-muted-fg); font-weight: 500; }
.vx-stat dd { margin: 0; font: 650 22px/1.2 Manrope, Geist, system-ui, sans-serif; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.vx-stat small { color: var(--vx-muted-fg); font-size: 12px; }
.vx-table-wrap { overflow-x: auto; border: 1px solid var(--vx-border); border-radius: 10px; }
.vx-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.vx-table th { text-align: left; font-weight: 550; font-size: 12px; color: var(--vx-muted-fg); background: var(--vx-muted); padding: 8px 12px; white-space: nowrap; }
.vx-table td { padding: 9px 12px; border-top: 1px solid var(--vx-border); vertical-align: middle; }
.vx-table td[data-numeric], .vx-table th[data-numeric] { text-align: right; font-variant-numeric: tabular-nums; }
.vx-table tr[data-selected="true"] td { background: var(--vx-selected); }
.vx-tabs { display: flex; gap: 2px; padding: 3px; background: var(--vx-muted); border-radius: 10px; width: fit-content; max-width: 100%; overflow-x: auto; }
.vx-tabs button { border: 0; background: transparent; color: var(--vx-muted-fg); padding: 6px 12px; border-radius: 7px; font: inherit; font-weight: 550; cursor: pointer; white-space: nowrap; }
.vx-tabs button[aria-selected="true"] { background: var(--vx-card); color: var(--vx-fg); box-shadow: 0 1px 2px rgb(0 0 0 / .08); }
.vx-empty { display: grid; justify-items: center; gap: 6px; text-align: center; padding: 36px 16px; color: var(--vx-muted-fg); }
.vx-empty strong { color: var(--vx-fg); font-size: 15px; }
.vx-empty p { margin: 0; max-width: 48ch; }
.vx-skeleton { border-radius: 8px; background: linear-gradient(90deg, var(--vx-muted), var(--vx-selected), var(--vx-muted)); background-size: 200% 100%; animation: vx-shimmer 1.4s ease-in-out infinite; min-height: 16px; }
@keyframes vx-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
@media (prefers-reduced-motion: reduce) { .vx-skeleton { animation: none; } }
.vx-progress { height: 8px; border-radius: 999px; background: var(--vx-muted); overflow: hidden; }
.vx-progress > i { display: block; height: 100%; background: var(--vx-primary); border-radius: inherit; }
.vx-progress[data-tone="success"] > i { background: var(--vx-success); }
.vx-progress[data-tone="warning"] > i { background: var(--vx-warning); }
.vx-progress[data-tone="critical"] > i { background: var(--vx-danger); }
.vx-list { list-style: none; margin: 0; padding: 0; display: grid; }
.vx-list > li { padding: 10px 0; border-top: 1px solid var(--vx-border); display: flex; gap: 12px; align-items: center; justify-content: space-between; }
.vx-list > li:first-child { border-top: 0; }
.vx-bars { display: flex; align-items: flex-end; gap: 2px; height: 120px; }
.vx-bars > i { flex: 1; min-width: 2px; background: var(--vx-accent); border-radius: 3px 3px 0 0; opacity: .85; }
.vx-bars > i[data-muted] { background: var(--vx-border); }
.vx-divider { border: 0; border-top: 1px solid var(--vx-border); margin: 4px 0; }
.vx-kbd { font: 12px ui-monospace, monospace; padding: 1px 5px; border: 1px solid var(--vx-border); border-radius: 4px; background: var(--vx-muted); }
.vx-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;
