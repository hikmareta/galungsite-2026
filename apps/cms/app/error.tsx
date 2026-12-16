"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Galung CMS] Unhandled route error.", {
      digest: error.digest,
      error,
    });
  }, [error]);

  return (
    <main className="error-screen">
      <h1>Terjadi kesalahan</h1>
      <p>CMS tidak dapat memuat data saat ini.</p>
      {error.digest && <small>Referensi kesalahan: {error.digest}</small>}
      <button className="button button-primary" onClick={reset}>
        Coba lagi
      </button>
    </main>
  );
}
