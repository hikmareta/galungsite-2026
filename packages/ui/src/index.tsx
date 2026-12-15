import type { ButtonHTMLAttributes, HTMLAttributes, PropsWithChildren, ReactNode } from "react";

export { Icon } from "./icon";
export type { IconName } from "./icon";
export { LoadingScreen } from "./loading-screen";
export { PageSections } from "./page-sections";

export function Card({
  children,
  variant = "feature",
  className = "",
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLDivElement>> & {
  variant?: "feature" | "dashboard" | "article" | "media" | "statistic";
}) {
  return (
    <div className={`ui-card ui-card-${variant} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function FormField({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="field-control">
      <span>{label}</span>
      {children}
      {help && <span className="field-help">{help}</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

type ButtonProps = PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>> & {
  variant?: "primary" | "secondary" | "dark" | "text";
  loading?: boolean;
};

export function Button({
  children,
  variant = "primary",
  loading = false,
  className = "",
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`ui-button ui-button-${variant} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="ui-button-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
