import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import argon2 from "argon2";
import { db } from "@galung/database";

export const SESSION_COOKIE = "galung_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
};
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });
export const verifyPassword = (hash: string, password: string) => argon2.verify(hash, password);

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          roles: {
            include: { role: { include: { permissions: { include: { permission: true } } } } },
          },
        },
      },
    },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.isActive) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    roles: session.user.roles.map(({ role }) => role.name),
    permissions: session.user.roles.flatMap(({ role }) =>
      role.permissions.map(({ permission }) => permission.key),
    ),
  };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(SESSION_COOKIE);
}

export function revokeUserSessions(userId: string) {
  return db.session.deleteMany({ where: { userId } });
}

export const hasRole = (user: SessionUser | null | undefined, role: string) =>
  Boolean(user?.roles.includes(role));
export const hasPermission = (user: SessionUser | null | undefined, permission: string) =>
  Boolean(user?.permissions.includes(permission) || user?.roles.includes("ADMIN"));

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LIMIT = 5;
const LOGIN_BLOCK_MS = 15 * 60 * 1000;
export async function checkLoginRateLimit(key: string) {
  const now = new Date();
  const record = await db.loginAttempt.findUnique({ where: { key } });
  if (!record) return { allowed: true };
  if (record.blockedUntil && record.blockedUntil > now)
    return {
      allowed: false,
      retryAfter: Math.ceil((record.blockedUntil.getTime() - now.getTime()) / 1000),
    };
  if (now.getTime() - record.windowStart.getTime() >= LOGIN_WINDOW_MS) {
    await db.loginAttempt.update({
      where: { key },
      data: { attempts: 0, windowStart: now, blockedUntil: null },
    });
    return { allowed: true };
  }
  return { allowed: record.attempts < LOGIN_LIMIT };
}
export async function recordLoginFailure(key: string) {
  await db.$transaction(
    async (tx) => {
      const now = new Date();
      const current = await tx.loginAttempt.findUnique({ where: { key } });
      if (!current || now.getTime() - current.windowStart.getTime() >= LOGIN_WINDOW_MS) {
        await tx.loginAttempt.upsert({
          where: { key },
          create: { key, attempts: 1, windowStart: now },
          update: { attempts: 1, windowStart: now, blockedUntil: null },
        });
        return;
      }
      const attempts = current.attempts + 1;
      await tx.loginAttempt.update({
        where: { key },
        data: {
          attempts,
          blockedUntil: attempts >= LOGIN_LIMIT ? new Date(now.getTime() + LOGIN_BLOCK_MS) : null,
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
export async function clearLoginRateLimit(key: string) {
  await db.loginAttempt.deleteMany({ where: { key } });
}

export async function writeAuditLog(input: {
  action:
    | "LOGIN"
    | "LOGOUT"
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "PUBLISH"
    | "USER_CHANGE"
    | "CONFIG_CHANGE";
  entityType: string;
  entityId?: string;
  userId?: string;
  metadata?: object;
  ipAddress?: string;
  userAgent?: string;
}) {
  return db.auditLog.create({ data: input });
}
