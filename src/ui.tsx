"use client";
import { useId, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";

/**
 * The Velarvia UI kit. Apps built with it look at home in the dashboard and
 * follow its light and dark themes without extra work.
 */

export function Page({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="vx-page">
      <header className="vx-page-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="vx-actions">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Card({ title, description, actions, children, as: Tag = "section" }: { title?: string; description?: ReactNode; actions?: ReactNode; children?: ReactNode; as?: "section" | "div" | "article" }) {
  return (
    <Tag className="vx-card" aria-label={title}>
      {(title || actions) && (
        <header>
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="vx-actions">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}

type Gap = 4 | 8 | 12 | 16 | 20 | 24 | 32;
export function Stack({ gap = 12, children }: { gap?: Gap; children: ReactNode }) {
  return <div className="vx-stack" style={{ "--vx-gap": `${gap}px` } as CSSProperties}>{children}</div>;
}
export function Inline({ gap = 8, children, justify }: { gap?: Gap; children: ReactNode; justify?: "start" | "between" | "end" }) {
  return <div className="vx-inline" style={{ "--vx-gap": `${gap}px`, justifyContent: justify === "between" ? "space-between" : justify === "end" ? "flex-end" : undefined } as CSSProperties}>{children}</div>;
}
export function Grid({ min = 220, gap = 16, children }: { min?: number; gap?: Gap; children: ReactNode }) {
  return <div className="vx-grid" style={{ "--vx-min": `${min}px`, "--vx-gap": `${gap}px` } as CSSProperties}>{children}</div>;
}
export function Split({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return <div className="vx-split"><div className="vx-stack">{children}</div><aside className="vx-stack">{aside}</aside></div>;
}
export function Text({ tone, size, children, as: Tag = "p" }: { tone?: "muted"; size?: "small"; children: ReactNode; as?: "p" | "span" | "div" }) {
  return <Tag className={[tone === "muted" && "vx-text-muted", size === "small" && "vx-text-small"].filter(Boolean).join(" ") || undefined} style={Tag === "p" ? { margin: 0 } : undefined}>{children}</Tag>;
}

export function Button({ variant = "secondary", size, loading, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "critical" | "plain"; size?: "small"; loading?: boolean }) {
  return (
    <button type="button" className="vx-button" data-variant={variant} data-size={size} aria-busy={loading || undefined} disabled={rest.disabled || loading} {...rest}>
      {loading ? "Working…" : children}
    </button>
  );
}

function Field({ label, help, error, children, id }: { label: ReactNode; help?: ReactNode; error?: string | null; children: ReactNode; id: string }) {
  return (
    <label className="vx-field" htmlFor={id}>
      <span>{label}</span>
      {children}
      {error ? <span className="vx-error" id={`${id}-error`} role="alert">{error}</span> : help ? <span className="vx-help" id={`${id}-help`}>{help}</span> : null}
    </label>
  );
}

export function TextField({ label, help, error, value, onChange, multiline, ...rest }: { label: ReactNode; help?: ReactNode; error?: string | null; value: string; onChange: (value: string) => void; multiline?: boolean; placeholder?: string; maxLength?: number; type?: "text" | "email" | "search" | "date" | "url"; disabled?: boolean; required?: boolean }) {
  const id = useId();
  const described = error ? `${id}-error` : help ? `${id}-help` : undefined;
  return (
    <Field label={label} help={help} error={error} id={id}>
      {multiline
        ? <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={!!error || undefined} aria-describedby={described} {...rest} />
        : <input id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={!!error || undefined} aria-describedby={described} {...rest} />}
    </Field>
  );
}

export function NumberField({ label, help, error, value, onChange, min, max, step, suffix, disabled }: { label: ReactNode; help?: ReactNode; error?: string | null; value: number | ""; onChange: (value: number | "") => void; min?: number; max?: number; step?: number; suffix?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <Field label={<>{label}{suffix && <small> ({suffix})</small>}</>} help={help} error={error} id={id}>
      <input id={id} type="number" inputMode="decimal" value={value} min={min} max={max} step={step ?? "any"} disabled={disabled}
        onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))}
        aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : help ? `${id}-help` : undefined} />
    </Field>
  );
}

export function Select<V extends string>({ label, help, value, onChange, options, disabled }: { label: ReactNode; help?: ReactNode; value: V; onChange: (value: V) => void; options: readonly { value: V; label: string }[]; disabled?: boolean }) {
  const id = useId();
  return (
    <Field label={label} help={help} id={id}>
      <select id={id} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as V)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
}

export function Checkbox({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <label className="vx-check">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export type Tone = "success" | "warning" | "critical" | "info";
export function Badge({ tone, children }: { tone?: Tone; children: ReactNode }) {
  return <span className="vx-badge" data-tone={tone}>{children}</span>;
}
export function Banner({ tone, title, children, action }: { tone?: Exclude<Tone, "info">; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="vx-banner" data-tone={tone} role={tone === "critical" ? "alert" : "status"}>
      <strong>{title}</strong>
      {children && <div>{children}</div>}
      {action && <div className="vx-actions">{action}</div>}
    </div>
  );
}
export function Stat({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <dl className="vx-stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {detail && <small>{detail}</small>}
    </dl>
  );
}
export function ProgressBar({ value, tone, label }: { value: number; tone?: Exclude<Tone, "info">; label: string }) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className="vx-progress" data-tone={tone} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamped * 100)}>
      <i style={{ width: `${clamped * 100}%` }} />
    </div>
  );
}
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="vx-empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
export function Skeleton({ lines = 3, height = 16 }: { lines?: number; height?: number }) {
  return (
    <div className="vx-stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, index) => <div key={index} className="vx-skeleton" style={{ height, width: `${100 - index * 12}%` }} />)}
    </div>
  );
}

export type Column<T> = { key: string; label: string; numeric?: boolean; render: (row: T) => ReactNode };
export function DataTable<T>({ rows, columns, rowKey, label, empty, selected }: { rows: readonly T[]; columns: readonly Column<T>[]; rowKey: (row: T) => string; label: string; empty?: ReactNode; selected?: (row: T) => boolean }) {
  if (!rows.length) return <>{empty ?? <EmptyState title="Nothing to show" />}</>;
  return (
    <div className="vx-table-wrap">
      <table className="vx-table" aria-label={label}>
        <thead><tr>{columns.map((column) => <th key={column.key} scope="col" data-numeric={column.numeric || undefined}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} data-selected={selected?.(row) || undefined}>
              {columns.map((column) => <td key={column.key} data-numeric={column.numeric || undefined}>{column.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs<V extends string>({ tabs, value, onChange, label }: { tabs: readonly { value: V; label: string }[]; value: V; onChange: (value: V) => void; label: string }) {
  return (
    <div className="vx-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button key={tab.value} role="tab" type="button" aria-selected={tab.value === value} tabIndex={tab.value === value ? 0 : -1}
          onClick={() => onChange(tab.value)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            const index = tabs.findIndex((entry) => entry.value === value);
            const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
            onChange(next.value);
            (event.currentTarget.parentElement?.querySelectorAll("button")[tabs.indexOf(next)] as HTMLButtonElement | undefined)?.focus();
          }}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** A small bar chart for daily series. Values are drawn relative to the largest. */
export function Bars({ values, label, format }: { values: readonly { label: string; value: number }[]; label: string; format?: (value: number) => string }) {
  const top = Math.max(1, ...values.map((entry) => entry.value));
  return (
    <div className="vx-bars" role="img" aria-label={label}>
      {values.map((entry) => (
        <i key={entry.label} title={`${entry.label}: ${format ? format(entry.value) : entry.value}`} data-muted={entry.value === 0 || undefined} style={{ height: `${Math.max(2, (100 * entry.value) / top)}%` }} />
      ))}
    </div>
  );
}

/** Confirms a destructive or bulk action inline, without a modal. */
export function ConfirmButton({ children, confirm, onConfirm, variant = "critical", disabled }: { children: ReactNode; confirm: string; onConfirm: () => void | Promise<void>; variant?: "primary" | "critical"; disabled?: boolean }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) return <Button variant={variant === "critical" ? "secondary" : "primary"} disabled={disabled} onClick={() => setAsking(true)}>{children}</Button>;
  return (
    <span className="vx-inline" role="group" aria-label="Confirm">
      <Text size="small" as="span">{confirm}</Text>
      <Button variant={variant} size="small" loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); setAsking(false); } }}>Confirm</Button>
      <Button variant="plain" size="small" onClick={() => setAsking(false)}>Cancel</Button>
    </span>
  );
}

/** Turns rows into a CSV file and downloads it. */
export function downloadCsv(filename: string, header: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]) {
  const cell = (value: string | number | null | undefined) => {
    const text = value == null ? "" : String(value);
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
