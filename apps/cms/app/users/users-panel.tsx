"use client";
import { useState } from "react";
type User = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  roles: { id: string; name: string }[];
};
export function UsersPanel({
  initialUsers,
  roleOptions,
}: {
  initialUsers: User[];
  roleOptions: { id: string; name: string }[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        roleIds: [form.get("roleId")],
      }),
    });
    const result = await response.json();
    if (!response.ok) setMessage(result.error ?? "Gagal menyimpan.");
    else {
      setMessage("Pengguna berhasil dibuat.");
      setOpen(false);
      window.location.reload();
    }
    setPending(false);
  }
  async function toggleActive(item: User) {
    const action = item.isActive ? "Nonaktifkan" : "Aktifkan";
    if (!window.confirm(`${action} pengguna ${item.name}?`)) return;
    setPending(true);
    const response = await fetch(`/api/users/${item.id}`, {
      method: item.isActive ? "DELETE" : "PATCH",
      ...(item.isActive
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ isActive: true }),
          }),
    });
    const result = await response.json();
    setMessage(
      response.ok
        ? `Pengguna ${item.isActive ? "dinonaktifkan" : "diaktifkan"}.`
        : (result.error ?? `Gagal ${action.toLowerCase()} pengguna.`),
    );
    if (response.ok)
      setUsers(
        users.map((user) =>
          user.id === item.id ? { ...user, isActive: result.isActive ?? !item.isActive } : user,
        ),
      );
    setPending(false);
  }
  async function update(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setPending(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/users/${editing.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password") || undefined,
        roleIds: [form.get("roleId")],
      }),
    });
    const result = await response.json();
    setMessage(
      response.ok ? "Pengguna berhasil diperbarui." : (result.error ?? "Gagal memperbarui."),
    );
    if (response.ok) {
      setUsers(
        users.map((user) =>
          user.id === editing.id
            ? {
                ...user,
                name: result.user.name,
                email: result.user.email,
                roles: roleOptions.filter((role) => role.id === form.get("roleId")),
              }
            : user,
        ),
      );
      setEditing(null);
    }
    setPending(false);
  }
  return (
    <>
      <div className="panel-actions">
        <button
          className="button button-primary"
          onClick={() => {
            setOpen(!open);
            setEditing(null);
          }}
        >
          + Tambah pengguna
        </button>
      </div>
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      {open && (
        <form className="user-form" onSubmit={create}>
          <input name="name" placeholder="Nama lengkap" required minLength={2} />
          <input name="email" type="email" placeholder="Email" required />
          <input
            name="password"
            type="password"
            placeholder="Password minimal 12 karakter"
            required
            minLength={12}
          />
          <select name="roleId" defaultValue={roleOptions[0]?.id} required>
            {roleOptions.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
          <button className="button button-primary" disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan pengguna"}
          </button>
        </form>
      )}
      {editing && (
        <form className="user-form" onSubmit={update}>
          <input name="name" defaultValue={editing.name} required minLength={2} />
          <input name="email" type="email" defaultValue={editing.email} required />
          <input
            name="password"
            type="password"
            placeholder="Kosongkan jika tidak diubah"
            minLength={12}
          />
          <select name="roleId" defaultValue={editing.roles[0]?.id} required>
            {roleOptions.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
          <button className="button button-primary" disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan perubahan"}
          </button>
        </form>
      )}
      <div className="user-list">
        {users.length ? (
          users.map((item) => (
            <div className="list-row" data-testid={`user-row-${item.id}`} key={item.id}>
              <span className="avatar">{item.name[0]}</span>
              <div>
                <strong>{item.name}</strong>
                <small>{item.email}</small>
              </div>
              <span className="badge">{item.roles.map((role) => role.name).join(", ")}</span>
              <span className={item.isActive ? "status-active" : "status-inactive"}>
                {item.isActive ? "Aktif" : "Nonaktif"}
              </span>
              <button
                className="text-button"
                disabled={pending}
                onClick={() => {
                  setEditing(item);
                  setOpen(false);
                }}
              >
                Edit
              </button>
              <button className="text-button" disabled={pending} onClick={() => toggleActive(item)}>
                {item.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>Belum ada pengguna.</p>
          </div>
        )}
      </div>
    </>
  );
}
