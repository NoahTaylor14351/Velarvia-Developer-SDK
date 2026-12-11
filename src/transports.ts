import { VelarviaError, errorCodes, type ErrorCode, type Transport } from "./client";
import type { MethodName } from "./methods";

/**
 * Calls the Velarvia host over HTTP. Used by first-party apps inside the
 * dashboard; the host checks the session, the installation and the scope.
 */
export function httpTransport(options: { endpoint?: string; storeId: string; appId: string; fetch?: typeof fetch }): Transport {
  const endpoint = options.endpoint ?? "/api/apps/sdk";
  const send = options.fetch ?? fetch;
  return async (method, params) => {
    const response = await send(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ store: options.storeId, app: options.appId, method, params }),
    }).catch(() => null);
    if (!response) throw new VelarviaError("unavailable");
    const body = (await response.json().catch(() => null)) as { result?: unknown; error?: { code?: string; message?: string } } | null;
    if (response.ok && body && "result" in body) return body.result;
    const code = (body?.error?.code ?? "unavailable") as ErrorCode;
    throw new VelarviaError(code in errorCodes ? code : "unavailable", body?.error?.message);
  };
}

/** Messages exchanged between a sandboxed app frame and its host. */
export type BridgeMessage =
  | { velarvia: 1; type: "ready" }
  | { velarvia: 1; type: "call"; id: number; method: MethodName; params: Record<string, unknown> }
  | { velarvia: 1; type: "result"; id: number; ok: true; result: unknown }
  | { velarvia: 1; type: "result"; id: number; ok: false; error: { code: ErrorCode; message: string } }
  | { velarvia: 1; type: "init"; app: { id: string; name: string; page: string | null }; store: { name: string; currency: string }; theme: "light" | "dark" }
  | { velarvia: 1; type: "ui"; action: "toast"; message: string; tone?: "info" | "success" | "warning" | "critical" }
  | { velarvia: 1; type: "ui"; action: "navigate"; page: string }
  | { velarvia: 1; type: "ui"; action: "resize"; height: number };

export function isBridgeMessage(value: unknown): value is BridgeMessage {
  return !!value && typeof value === "object" && (value as { velarvia?: unknown }).velarvia === 1 && typeof (value as { type?: unknown }).type === "string";
}

/**
 * Runs on the host side of an app frame: answers calls from the frame with
 * the given transport, and only ever talks to that one frame.
 */
export function connectFrame(frame: HTMLIFrameElement, transport: Transport, handlers: {
  init: Extract<BridgeMessage, { type: "init" }>;
  toast?: (message: string, tone?: "info" | "success" | "warning" | "critical") => void;
  navigate?: (page: string) => void;
  resize?: (height: number) => void;
  onCall?: (method: MethodName, ok: boolean) => void;
}) {
  const post = (message: BridgeMessage) => frame.contentWindow?.postMessage(message, "*");
  let calls = 0;
  let windowStart = Date.now();
  async function listener(event: MessageEvent) {
    // Sandboxed frames have an opaque origin, so trust the window, not the origin.
    if (event.source !== frame.contentWindow || !isBridgeMessage(event.data)) return;
    const message = event.data;
    if (message.type === "ready") post(handlers.init);
    else if (message.type === "ui") {
      if (message.action === "toast") handlers.toast?.(String(message.message).slice(0, 200), (["info", "success", "warning", "critical"] as const).find((tone) => tone === message.tone) ?? "info");
      if (message.action === "navigate") handlers.navigate?.(String(message.page));
      if (message.action === "resize") handlers.resize?.(Math.max(120, Math.min(8000, Number(message.height) || 0)));
    } else if (message.type === "call" && Number.isSafeInteger(message.id)) {
      if (Date.now() - windowStart > 10000) { windowStart = Date.now(); calls = 0; }
      if (++calls > 120) {
        post({ velarvia: 1, type: "result", id: message.id, ok: false, error: { code: "limit_reached", message: "Too many calls. Wait a few seconds." } });
        return;
      }
      try {
        const result = await transport(message.method, message.params ?? {});
        handlers.onCall?.(message.method, true);
        post({ velarvia: 1, type: "result", id: message.id, ok: true, result });
      } catch (error) {
        handlers.onCall?.(message.method, false);
        const known = error instanceof VelarviaError;
        post({ velarvia: 1, type: "result", id: message.id, ok: false, error: { code: known ? error.code : "unavailable", message: known ? error.message : "The call failed." } });
      }
    }
  }
  window.addEventListener("message", listener);
  return () => window.removeEventListener("message", listener);
}
