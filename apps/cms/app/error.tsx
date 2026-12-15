"use client";
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="error-screen">
      <h1>Terjadi kesalahan</h1>
      <p>CMS tidak dapat memuat data saat ini.</p>
      <button className="button button-primary" onClick={reset}>
        Coba lagi
      </button>
    </main>
  );
}
