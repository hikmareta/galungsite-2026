import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

export { PageSections } from "./page-sections";

export function Button({
  children,
  ...props
}: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return (
    <button type="button" {...props}>
      {children}
    </button>
  );
}
