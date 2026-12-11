export type { Locale } from "@galung/config";
export type ContentStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
export type UserRole = "ADMIN" | "EDITOR";
export type Section = { type: string; data: Record<string, unknown> };
