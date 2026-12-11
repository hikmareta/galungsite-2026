export type SessionUser = { id: string; email: string; role: "ADMIN" | "EDITOR" };
export const hasRole = (user: SessionUser | null | undefined, role: SessionUser["role"]) =>
  user?.role === role;
