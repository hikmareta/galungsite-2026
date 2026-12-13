import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

export { AnnouncementPage } from "./announcement-page";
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
