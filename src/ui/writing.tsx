"use client";
// Text controls for writing on paper (the article editor and its panels): a borderless autosizing area for
// titles and captions, and labelled fields for settings. Inputs stay 16px on phones (mobile-web M3).
import { useLayoutEffect, useRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

import { cx } from "./primitives";

const AREA = {
  /** The article title: big handwriting-free display type, as it will read. */
  title: "font-sans text-32 leading-115 font-semibold tracking-n020 md:text-40",
  subtitle: "font-sans text-18 leading-140 text-muted-strong md:text-20",
  caption: "text-center font-sans text-16 leading-140 text-muted md:text-14",
  plain: "font-sans text-16 leading-150",
} as const;

interface WritingAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
  value: string;
  onValue: (v: string) => void;
  variant?: keyof typeof AREA;
}

/** A borderless textarea that grows with its text (no scrollbars), for titles, subtitles and captions. */
export function WritingArea({ value, onValue, variant = "plain", className, ...rest }: WritingAreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Measure the DOM after each render (value or width changes): the height follows the wrapped text.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  });
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onValue(e.target.value.replace(/\n/g, variant === "plain" ? "\n" : " "))}
      className={cx(
        "block w-full resize-none overflow-hidden bg-transparent text-paper-ink outline-none placeholder:text-paper-muted focus-visible:outline-none",
        AREA[variant],
        className,
      )}
      {...rest}
    />
  );
}

/** A labelled field: label, control, then a hint or the error for it. */
export function Field({
  label,
  hint,
  error,
  count,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  count?: { n: number; max: number };
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-14 font-medium text-fg">
          {label}
        </label>
        {count ? (
          <span className={cx("num text-13", count.n > count.max ? "text-danger" : "text-muted")} aria-live="polite">
            {count.n}/{count.max}
          </span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p className="text-13 text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-13 leading-140 text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const BOX =
  "w-full rounded-sm border border-line-strong bg-bg px-3 text-16 text-fg transition-ink placeholder:text-muted focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-accent md:text-15";

export function FieldInput({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input aria-invalid={invalid || undefined} className={cx(BOX, "min-h-tap", invalid && "border-danger", className)} {...rest} />;
}

export function FieldTextArea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea aria-invalid={invalid || undefined} className={cx(BOX, "min-h-24 py-2.5 leading-150", invalid && "border-danger", className)} {...rest} />;
}

/** A compact borderless input inside a block on the page (alt text, link, button label). */
export function InlineInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "min-h-tap w-full min-w-0 rounded-sm bg-surface px-3 text-16 text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent md:text-14",
        className,
      )}
      {...rest}
    />
  );
}
