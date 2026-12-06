// Form controls (ui U5): the one place inputs, text areas, selects and toggle chips are styled. Built for paper
// surfaces (.paper remaps tokens to ink on paper). Inputs are 16px on phones (mobile-web M3) and 44px tall (M5);
// every control has a visible label, and hints/errors are tied to it with aria-describedby (react-design D14).
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cx } from "./primitives";

const CONTROL =
  "w-full rounded-md border border-line-strong bg-bg px-3 text-16 text-fg transition-ink placeholder:text-muted focus-visible:border-fg aria-invalid:border-danger md:text-15";

/** A labelled field: label, the control (given the ids), an optional hint and error. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  /** Render the control with these props spread on it. */
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
  className?: string;
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-14 font-medium text-fg">
        {label}
      </label>
      {children({ id, "aria-describedby": describedBy, ...(error ? { "aria-invalid": true as const } : {}) })}
      {hint ? (
        <p id={`${id}-hint`} className="text-13 leading-150 text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-13 leading-150 font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(CONTROL, "min-h-tap", className)} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(CONTROL, "min-h-24 py-2.5 leading-150", className)} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(CONTROL, "min-h-tap pr-8", className)}>
      {children}
    </select>
  );
}

/** A group of on/off chips (checkboxes) with a visible legend: schools, projects. */
export function ChipGroup({ legend, hint, children }: { legend: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-14 font-medium text-fg">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {hint ? <p className="text-13 leading-150 text-muted">{hint}</p> : null}
    </fieldset>
  );
}

/** One chip: a checkbox drawn as a pill; checked is filled with ink and ticked (not color alone, D16). */
export function ToggleChip({
  checked,
  onChange,
  children,
  name,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  name?: string;
}) {
  return (
    <label
      className={cx(
        "press flex min-h-tap cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-14 font-medium transition-ink select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent md:min-h-9",
        checked ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:bg-surface",
      )}
    >
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      {checked ? (
        <span aria-hidden className="-ml-0.5 text-13">
          ✓
        </span>
      ) : null}
      {children}
    </label>
  );
}

/** A form-level message: errors are announced (role=alert); confirmations are polite (role=status). */
export function FormMessage({ tone = "error", children }: { tone?: "error" | "done"; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cx("text-15 leading-150 font-medium", tone === "error" ? "text-danger" : "text-fg")}>
      {children}
    </p>
  );
}

/** A value posted with a form but not shown. */
export function HiddenInput({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

/** Tells password managers which account a new password belongs to (not shown). */
export function UsernameHint({ value }: { value: string }) {
  return <input type="email" name="username" autoComplete="username" value={value} readOnly hidden />;
}

/** The native file picker, hidden: a Button opens it (ref.current.click()) so the control looks like the rest. */
export function HiddenFileInput({ ref, accept, onFile }: { ref: Ref<HTMLInputElement>; accept: string; onFile: (file: File | undefined) => void }) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );
}

/** A chosen tag with its own remove button (interests). */
export function RemovableTag({ children, onRemove, label }: { children: ReactNode; onRemove: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={label}
      className="press inline-flex min-h-tap items-center gap-1 rounded-full bg-surface pr-2 pl-3 text-14 transition-ink hover:bg-line md:min-h-8"
    >
      {children}
      <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

/** A field only bots fill in (they fill every field). Hidden from people and screen readers, skipped by Tab. */
export function Honeypot({ name = "website", value, onChange }: { name?: string; value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden className="sr-only">
      <input type="text" name={name} tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
