"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { VelarviaClient } from "./client";
import type { AppManifest } from "./manifest";
import type { JsonValue, Store } from "./types";
import { uiStyles } from "./ui-styles";

type AppContextValue = {
  client: VelarviaClient;
  manifest: AppManifest;
  store: Pick<Store, "name" | "currency">;
};
const AppContext = createContext<AppContextValue | null>(null);

/** Provides the client to an app's components. The host renders this for you. */
export function AppProvider({ value, children }: { value: AppContextValue; children: ReactNode }) {
  return (
    <AppContext.Provider value={value}>
      <style href="velarvia-ui-kit" precedence="default">{uiStyles}</style>
      <div className="vx-app">{children}</div>
    </AppContext.Provider>
  );
}

/** The client, manifest and store for the running app. */
export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw Error("useApp must be used inside an app rendered by the Velarvia host.");
  return value;
}

export type QueryState<T> = { data: T | undefined; error: Error | null; loading: boolean; reload: () => void };

/**
 * Loads data and tracks loading and error states. Re-runs when a value in
 * `keys` changes; stale answers from an earlier run are ignored.
 */
export function useQuery<T>(load: (client: VelarviaClient) => Promise<T>, keys: readonly unknown[] = []): QueryState<T> {
  const { client } = useApp();
  const [attempt, setAttempt] = useState(0);
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });
  // Loading is derived: the request is in flight until an answer for this exact request arrives.
  const request = `${attempt}:${JSON.stringify(keys)}`;
  const [state, setState] = useState<{ data: T | undefined; error: Error | null; settled: string | null }>({ data: undefined, error: null, settled: null });
  useEffect(() => {
    let live = true;
    loader.current(client).then(
      (data) => live && setState({ data, error: null, settled: request }),
      (error: unknown) => live && setState((previous) => ({ data: previous.data, error: error instanceof Error ? error : Error(String(error)), settled: request })),
    );
    return () => { live = false; };
  }, [client, request]);
  const loading = state.settled !== request;
  return { data: state.data, error: loading ? null : state.error, loading, reload: useCallback(() => setAttempt((value) => value + 1), []) };
}

/** Runs a change and tracks whether it is in progress or failed. */
export function useMutation<A extends unknown[], T>(run: (client: VelarviaClient, ...args: A) => Promise<T>) {
  const { client } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const mutate = useCallback(async (...args: A) => {
    setPending(true);
    setError(null);
    try {
      return await run(client, ...args);
    } catch (caught) {
      const failure = caught instanceof Error ? caught : Error(String(caught));
      setError(failure);
      throw failure;
    } finally {
      setPending(false);
    }
  }, [client, run]);
  return { mutate, pending, error };
}

/**
 * A value kept in the app's storage. Reads once, then writes on save.
 * Returns the fallback until the stored value has loaded.
 */
export function useStoredValue<T extends JsonValue>(key: string, fallback: T) {
  const { client } = useApp();
  const query = useQuery((c) => c.storage.get<T>(key), [key]);
  const [local, setLocal] = useState<T | undefined>(undefined);
  const value = local ?? query.data ?? fallback;
  const save = useCallback(async (next: T) => {
    setLocal(next);
    await client.storage.set(key, next);
  }, [client, key]);
  return { value, save, loading: query.loading && local === undefined, error: query.error };
}

/** Formats minor units in the store's currency. */
export function useMoney() {
  const { store } = useApp();
  return useCallback((minor: number | null | undefined) =>
    minor == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: store.currency }).format(minor / 100), [store.currency]);
}
