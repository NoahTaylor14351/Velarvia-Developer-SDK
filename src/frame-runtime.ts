import { methodNames } from "./methods";
import { uiStyles } from "./ui-styles";

/**
 * The runtime injected into every sandboxed app frame. It gives app code a
 * global `velarvia` object with the same data API as the typed client, a
 * small element helper and the UI kit's styles. The frame has an opaque
 * origin and a policy that blocks network access, so the bridge is the only
 * way out.
 */
export const frameRuntimeScript = `(() => {
  const pending = new Map();
  let next = 1;
  let context = null;
  const waiting = [];
  const post = (message) => parent.postMessage(Object.assign({ velarvia: 1 }, message), "*");
  addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const message = event.data;
    if (!message || message.velarvia !== 1) return;
    if (message.type === "init") {
      context = { app: message.app, store: message.store, theme: message.theme };
      document.documentElement.dataset.theme = message.theme;
      waiting.splice(0).forEach((callback) => run(callback));
    }
    if (message.type === "result" && pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer);
      pending.delete(message.id);
      if (message.ok) resolve(message.result);
      else { const error = new Error(message.error.message); error.code = message.error.code; reject(error); }
    }
  });
  function run(callback) {
    Promise.resolve().then(() => callback(context)).catch((error) => {
      console.error(error);
      velarvia.ui.toast(error && error.message ? error.message : "Something went wrong", "critical");
    });
  }
  function call(method, params) {
    return new Promise((resolve, reject) => {
      const id = next++;
      const timer = setTimeout(() => { pending.delete(id); const error = new Error("The host did not answer in time."); error.code = "timeout"; reject(error); }, 15000);
      pending.set(id, { resolve, reject, timer });
      post({ type: "call", id, method, params: params || {} });
    });
  }
  const velarvia = {
    call,
    ready(callback) { if (context) run(callback); else waiting.push(callback); },
    get context() { return context; },
    ui: {
      toast: (message, tone) => post({ type: "ui", action: "toast", message: String(message), tone: tone || "info" }),
      navigate: (page) => post({ type: "ui", action: "navigate", page: String(page) }),
    },
    money(minor, currency) {
      return new Intl.NumberFormat("en-GB", { style: "currency", currency: currency || (context && context.store.currency) || "GBP" }).format((minor || 0) / 100);
    },
    h(tag, props, ...children) {
      const element = document.createElement(tag);
      for (const [key, value] of Object.entries(props || {})) {
        if (value == null || value === false) continue;
        if (key.startsWith("on") && typeof value === "function") element.addEventListener(key.slice(2).toLowerCase(), value);
        else if (key === "class" || key === "className") element.className = value;
        else if (key === "style" && typeof value === "object") Object.assign(element.style, value);
        else element.setAttribute(key, value === true ? "" : String(value));
      }
      for (const child of children.flat(Infinity)) if (child != null && child !== false) element.append(child instanceof Node ? child : String(child));
      return element;
    },
    render(node, target) { const root = target || document.getElementById("app"); root.replaceChildren(node); },
  };
  for (const name of ${JSON.stringify(methodNames)}) {
    const [group, action] = name.split(".");
    velarvia[group] = velarvia[group] || {};
    velarvia[group][action] = (params) => call(name, params);
  }
  velarvia.storage.read = (key) => call("storage.get", { key }).then((entry) => entry ? entry.value : null);
  velarvia.storage.write = (key, value) => call("storage.set", { key, value });
  window.velarvia = Object.freeze(velarvia);
  new ResizeObserver(() => post({ type: "ui", action: "resize", height: document.documentElement.scrollHeight })).observe(document.documentElement);
  post({ type: "ready" });
})();`;

const escapeClosing = (value: string, tag: string) => value.replace(new RegExp(`</${tag}`, "gi"), `<\\/${tag}`);

/**
 * Builds the srcdoc for an app frame. The content security policy blocks
 * every network request (fetch, images from the web, fonts, form posts), so
 * an app can only reach store data through the bridge and its granted scopes.
 */
export function buildFrameDocument({ html = "", script = "", css = "" }: { html?: string; script?: string; css?: string }) {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'";
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${escapeClosing(uiStyles, "style")}</style>
<style>${escapeClosing(css, "style")}</style>
<script>${escapeClosing(frameRuntimeScript, "script")}</script>
</head>
<body class="vx-root">
<div id="app">${html}</div>
<script>${escapeClosing(script, "script")}</script>
</body>
</html>`;
}
