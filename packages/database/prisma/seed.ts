import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import argon2 from "argon2";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const permissions = [
  "content.read",
  "content.create",
  "content.update",
  "content.delete",
  "content.publish",
  "media.manage",
  "users.manage",
  "roles.manage",
  "settings.manage",
  "navigation.manage",
  "audit.read",
];
async function main() {
  const admin = await db.role.upsert({ where: { name: "ADMIN" }, update: {}, create: { name: "ADMIN", description: "Full access" } });
  const editor = await db.role.upsert({ where: { name: "EDITOR" }, update: {}, create: { name: "EDITOR", description: "Content management" } });
  for (const key of permissions) {
    const permission = await db.permission.upsert({ where: { key }, update: {}, create: { key } });
    await db.rolePermission.upsert({ where: { roleId_permissionId: { roleId: admin.id, permissionId: permission.id } }, update: {}, create: { roleId: admin.id, permissionId: permission.id } });
    if (["content.read", "content.create", "content.update", "content.delete", "content.publish", "navigation.manage"].includes(key)) {
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: editor.id, permissionId: permission.id } },
        update: {},
        create: { roleId: editor.id, permissionId: permission.id },
      });
    }
  }
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12) throw new Error("ADMIN_PASSWORD harus memiliki minimal 12 karakter.");
    const user = await db.user.upsert({
      where: { email },
      update: { name: process.env.ADMIN_NAME?.trim() || "Galung Admin", isActive: true },
      create: { email, name: process.env.ADMIN_NAME?.trim() || "Galung Admin", passwordHash: await argon2.hash(password, { type: argon2.argon2id }) },
    });
    await db.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: admin.id } }, update: {}, create: { userId: user.id, roleId: admin.id } });
  }
}
main().finally(() => db.$disconnect());
