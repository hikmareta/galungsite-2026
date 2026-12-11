import Link from "next/link";
import type { Locale } from "@galung/types";

const pageLocale: Locale = "id";

const features = [
  {
    title: "Visual dan intuitif",
    text: "Pemain mengikuti balok visual pada layar untuk mengetahui angklung yang perlu dibunyikan.",
  },
  {
    title: "Inklusif",
    text: "Dirancang agar orang dengan beragam usia, pengalaman, dan kemampuan dapat bermain bersama.",
  },
  {
    title: "Belajar bersama",
    text: "Membuka kesempatan bagi sekolah, komunitas, dan keluarga untuk bermusik bersama.",
  },
];

export default function HomePage() {
  return (
    <main>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "24px clamp(20px, 6vw, 88px)",
          background: "white",
        }}
      >
        <Link
          href="/"
          aria-label="Galung beranda"
          style={{ fontSize: 24, fontWeight: 800, letterSpacing: 2, textDecoration: "none" }}
        >
          GALUNG
        </Link>
        <nav aria-label="Navigasi utama" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <a href="#tentang">Tentang</a>
          <a href="#cara-kerja">Cara Kerja</a>
          <a href="#berita">Berita</a>
          <a href="#kontak">Kontak</a>
          <a href="/en" lang="en" data-current-locale={pageLocale}>
            EN
          </a>
        </nav>
      </header>
      <section
        style={{
          padding: "clamp(64px, 10vw, 132px) clamp(20px, 8vw, 120px)",
          background: "#173d52",
          color: "white",
        }}
      >
        <p style={{ color: "#f2b943", fontWeight: 700, letterSpacing: 2 }}>MUSIK UNTUK SEMUA</p>
        <h1
          style={{
            maxWidth: 850,
            fontSize: "clamp(42px, 7vw, 82px)",
            lineHeight: 1.02,
            margin: "16px 0 24px",
          }}
        >
          Bermain angklung, tanpa batas kemampuan.
        </h1>
        <p style={{ maxWidth: 650, fontSize: 19, lineHeight: 1.7, color: "#e2edf1" }}>
          Galung menghadirkan pengalaman bermain angklung yang visual, intuitif, dan inklusif—agar
          lebih banyak orang dapat bermusik bersama.
        </p>
        <a
          href="#tentang"
          style={{
            display: "inline-block",
            marginTop: 24,
            padding: "14px 22px",
            borderRadius: 8,
            background: "#f2b943",
            color: "#173d52",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          Kenali Galung
        </a>
      </section>
      <section id="tentang" style={{ padding: "76px clamp(20px, 8vw, 120px)" }}>
        <p style={{ color: "#168b78", fontWeight: 700 }}>TENTANG GALUNG</p>
        <h2 style={{ fontSize: "clamp(30px, 4vw, 48px)", maxWidth: 760 }}>
          Teknologi visual untuk pengalaman musik yang lebih terbuka.
        </h2>
        <p style={{ maxWidth: 760, lineHeight: 1.8 }}>
          Galung menggunakan tampilan balok yang bergerak menuju nomor angklung. Pemain mengikuti
          petunjuk visual pada monitor untuk mengetahui kapan harus memainkan angklung.
        </p>
      </section>
      <section
        id="cara-kerja"
        style={{ padding: "64px clamp(20px, 8vw, 120px)", background: "#edf4f1" }}
      >
        <h2 style={{ fontSize: 36 }}>Mengapa Galung?</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 20,
            marginTop: 28,
          }}
        >
          {features.map((feature) => (
            <article
              key={feature.title}
              style={{ background: "white", borderRadius: 16, padding: 24 }}
            >
              <h3>{feature.title}</h3>
              <p style={{ lineHeight: 1.7 }}>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="berita" style={{ padding: "64px clamp(20px, 8vw, 120px)" }}>
        <h2>Berita dan pengetahuan Galung</h2>
        <p>
          Artikel, panduan, dokumentasi kegiatan, dan cerita komunitas akan ditampilkan di bagian
          ini setelah CMS terhubung.
        </p>
      </section>
      <footer
        id="kontak"
        style={{ padding: "36px clamp(20px, 8vw, 120px)", background: "#173d52", color: "white" }}
      >
        <strong>GALUNG</strong>
        <p>Musik untuk semua.</p>
        <small>© {new Date().getFullYear()} Galung.</small>
      </footer>
    </main>
  );
}
