/**
 * Velarvia App SDK. Build apps for Velarvia stores: admin pages, event
 * handlers and visual flows, all through one typed data API.
 *
 * Server-safe entry: everything except React components and hooks, which
 * live in "./react" and "./ui".
 */
export * from "./scopes";
export * from "./events";
export * from "./manifest";
export * from "./methods";
export * from "./types";
export * from "./client";
export * from "./transports";
export * from "./fake-store";
export * from "./flows";
export * from "./frame-runtime";
export * from "./bundle";
export { uiStyles } from "./ui-styles";
export { defineApp, defineEventHandlers, type AppDefinition, type PageProps, type BlockProps, type EventContext, type EventHandlers } from "./define";
