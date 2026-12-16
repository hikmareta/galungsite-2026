"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(result.error ?? "Login gagal.");
      setPending(false);
      return;
    }
    router.replace("/dashboard");
    setPending(false);
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand login-brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <strong>galung</strong>
            <small>CONTENT STUDIO</small>
          </div>
        </div>
        <p className="eyebrow">CMS GALUNG</p>
        <h1>Masuk ke dashboard</h1>
        <p className="muted">Kelola konten Galung dengan aman.</p>
        <form onSubmit={submit} noValidate data-client-ready={hydrated ? "true" : "false"}>
          <label htmlFor="email">
            Email
            <input id="email" name="email" type="email" autoComplete="username" required />
          </label>
          <label htmlFor="password">
            Password
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button button-primary login-submit"
            disabled={pending || !hydrated}
            type="submit"
          >
            {pending ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}
