"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./announcement.module.css";

const features = [
  { icon: "bolt", title: "Performa Lebih Cepat", text: "Akses lebih lancar dan responsif." },
  { icon: "star", title: "Fitur Lebih Lengkap", text: "Kemudahan lebih banyak untuk Anda." },
  { icon: "shield", title: "Keamanan Lebih Baik", text: "Data Anda lebih terlindungi." },
  { icon: "heart", title: "Pengalaman Lebih Baik", text: "Desain yang lebih nyaman dan intuitif." },
];

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<string, React.ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="m18 6-12 12" />
        <path d="m6 6 12 12" />
      </>
    ),
    tools: (
      <>
        <path d="m14.7 6.3 3 3" />
        <path d="m5 21 7.4-7.4" />
        <path d="m13.4 5.6 2-2a4 4 0 0 1 5.6 5.6l-2 2-5.6-5.6Z" />
        <path d="m3 19 2 2" />
      </>
    ),
    bolt: <path d="m13 2-3 8h7l-6 12 1-9H5l8-11Z" />,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    heart: (
      <path d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.4Z" />
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z" />
        <path d="M4 21c2-5 6-9 12-12" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] ?? paths.leaf}</svg>;
}

function Brand() {
  return (
    <a className={styles.brand} href="https://galung.id">
      <span className={styles.brandMark} aria-hidden="true">G</span>
      <span className={styles.brandName}>
        galung<span>.id</span>
      </span>
    </a>
  );
}

export function AnnouncementPage({ contactEmail }: { contactEmail?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = [
    ["Beranda", "#top"],
    ["Tentang Kami", "#tentang"],
    ["Layanan", "#layanan"],
    ["Blog", "#blog"],
    ["Bantuan", "#kontak"],
  ];

  return (
    <main className={styles.page} id="top">
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.header}>
        <Brand />
        <button
          type="button"
          className={styles.menuToggle}
          aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>
        <nav
          id="main-navigation"
          className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ""}`}
          aria-label="Navigasi utama"
        >
          {nav.map(([label, href]) => (
            <a key={label} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
          <a className={styles.mobileInfo} href="#kontak" onClick={() => setMenuOpen(false)}>
            Informasi <Icon name="arrow" size={15} />
          </a>
        </nav>
        <a className={styles.headerInfo} href="#kontak">
          <span /> Informasi
        </a>
      </header>

      <section className={styles.hero} aria-labelledby="hero-heading">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span className={styles.badgeIcon}>
              <Icon name="tools" size={15} />
            </span>{" "}
            Dalam Pengembangan
          </p>
          <h1 id="hero-heading">
            Website Galung.id <span>Sedang dalam</span> Masa Pengembangan
          </h1>
          <p className={styles.heroDescription}>
            Kami sedang melakukan pembaruan untuk memberikan pengalaman yang lebih baik, lebih
            cepat, dan lebih bermanfaat bagi Anda.
          </p>
          <div className={styles.actions}>
            <a className={styles.secondaryButton} href="#kontak">
              Informasi Lebih Lanjut
            </a>
          </div>
          <div className={styles.heroNote}>
            <span className={styles.noteRule} />
            Sebuah pengalaman baru sedang disiapkan
          </div>
        </div>
        <div className={styles.heroArt}>
          <div className={styles.artCircle} aria-hidden="true" />
          <div className={styles.artLabel}>
            <span>01</span>
            <i /> Sebuah ruang digital baru
          </div>
          <div className={styles.imageFrame}>
            <Image
              src="/galung-development-hero.webp"
              alt="Laptop dengan layar hijau, helm putih, dan tanaman di atas pedestal batu alam"
              width={1448}
              height={1086}
              priority
              sizes="(max-width: 820px) 100vw, 52vw"
              className={styles.heroImage}
            />
          </div>
          <div className={styles.artCaption}>
            <span>GALUNG</span>
            <span>EST. 2026</span>
          </div>
          <span className={styles.artSpark} aria-hidden="true">
            ✳
          </span>
        </div>
      </section>

      <section id="tentang" className={styles.improvements} aria-labelledby="improvements-heading">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.sectionEyebrow}>LANGKAH BERIKUTNYA</p>
            <h2 id="improvements-heading">
              Apa yang Akan Datang<span>?</span>
            </h2>
          </div>
          <p>
            Kami sedang menyiapkan berbagai peningkatan untuk Anda, dengan perhatian pada setiap
            detail.
          </p>
        </div>
        <div className={styles.featureGrid} id="layanan">
          {features.map((feature, index) => (
            <article className={styles.feature} key={feature.title}>
              <div className={styles.featureTop}>
                <span className={styles.featureIcon}>
                  <Icon name={feature.icon} size={20} />
                </span>
                <span className={styles.featureNumber}>0{index + 1}</span>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
        <p className={styles.blogNote} id="blog">
          Artikel dan cerita Galung akan hadir bersama pengalaman baru kami.
        </p>
      </section>

      <section id="kontak" className={styles.contact} aria-labelledby="contact-heading">
        <div className={styles.contactOrnament} aria-hidden="true">
          <Icon name="leaf" size={170} />
        </div>
        <div className={styles.contactContent}>
          <div className={styles.contactIcon}>
            <Icon name="mail" size={23} />
          </div>
          <div>
            <p className={styles.contactEyebrow}>MARI TETAP TERHUBUNG</p>
            <h2 id="contact-heading">Tetap Terhubung dengan Kami</h2>
            <p className={styles.contactDescription}>
              Ikuti perkembangan terbaru kami melalui kanal resmi atau hubungi tim kami untuk
              mendapatkan informasi saat website sudah kembali.
            </p>
          </div>
          {contactEmail ? (
            <a className={styles.contactButton} href={`mailto:${contactEmail}`}>
              Hubungi Kami <Icon name="arrow" size={17} />
            </a>
          ) : null}
        </div>
        {!contactEmail && (
          <p className={styles.contactHint}>
            Saluran kontak resmi sedang disiapkan bersama website baru.
          </p>
        )}
      </section>

      <footer className={styles.footer} id="blog">
        <Brand />
        <p className={styles.tagline}>Bersama Membangun Masa Depan Digital.</p>
        <p className={styles.copyright}>© 2026 Galung. Hak cipta dilindungi.</p>
      </footer>
    </main>
  );
}
