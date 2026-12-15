import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan | Galung",
  robots: { index: false, follow: false, noarchive: true },
};

export default function NotFound() {
  return (
    <main className="page-section">
      <h1>Halaman tidak ditemukan</h1>
      <p>Konten yang Anda cari tidak tersedia.</p>
    </main>
  );
}
