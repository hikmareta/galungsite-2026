"use client";
import { useState } from "react";
type Permission = { id: string; key: string };
type Role = {
  id: string;
  name: string;
  description: string | null;
  permissions: { permission: Permission }[];
};
export function RolesPanel({ roles, permissions }: { roles: Role[]; permissions: Permission[] }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>, role: Role) {
    event.preventDefault();
    setPending(true);
    const ids = Array.from(new FormData(event.currentTarget).getAll("permission")).map(String);
    const response = await fetch("/api/roles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ roleId: role.id, permissionIds: ids }),
    });
    setMessage(
      response.ok ? `Permission ${role.name} berhasil disimpan.` : "Gagal menyimpan permission.",
    );
    setPending(false);
  }
  return (
    <>
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      <div className="dashboard-columns" style={{ marginTop: 32 }}>
        {roles.map((role) => (
          <form className="panel" key={role.id} onSubmit={(event) => save(event, role)}>
            <h2>{role.name}</h2>
            <p className="muted">{role.description}</p>
            <div className="permission-list">
              {permissions.map((permission) => (
                <label key={permission.id}>
                  <input
                    name="permission"
                    value={permission.id}
                    type="checkbox"
                    defaultChecked={role.permissions.some(
                      ({ permission: assigned }) => assigned.id === permission.id,
                    )}
                    disabled={role.name === "ADMIN"}
                  />{" "}
                  {permission.key}
                </label>
              ))}
            </div>
            {role.name !== "ADMIN" && (
              <button className="button button-primary" disabled={pending}>
                {pending ? "Menyimpan..." : "Simpan permission"}
              </button>
            )}
          </form>
        ))}
      </div>
    </>
  );
}
