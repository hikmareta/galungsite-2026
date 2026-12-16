"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export function CreatorProfile() {
  const [tab, setTab] = useState<"cerita" | "peran">("cerita");

  return (
    <section className="creator-profile">
      <div className="creator-glow creator-glow-one" aria-hidden="true" />
      <div className="creator-glow creator-glow-two" aria-hidden="true" />
      <div className="creator-profile-inner">
        <div className="creator-kicker">
          <span>Di balik Galung</span>
        </div>
        <div className="creator-grid">
          <div className="creator-visual-column">
            <article className="creator-portrait-card">
              <div className="creator-portrait">
                <Image
                  src="/images/creator/ardian-sumarwan.webp"
                  alt="Ardian Sumarwan, Pencipta Galung"
                  fill
                  sizes="(max-width: 900px) 100vw, 42vw"
                  priority
                />
                <div className="creator-portrait-overlay" />
                <div className="creator-portrait-copy">
                  <h1>Ardian Sumarwan</h1>
                  <p>Pencipta Galung</p>
                </div>
              </div>
              <p className="creator-availability">
                <span aria-hidden="true" /> Terbuka untuk percakapan dan kolaborasi
              </p>
            </article>
            <dl className="creator-facts">
              <div>
                <dt>Peran</dt>
                <dd>Pencipta Galung</dd>
              </div>
              <div>
                <dt>Berawal</dt>
                <dd>2022</dd>
              </div>
              <div>
                <dt>Fokus</dt>
                <dd>Musik inklusif</dd>
              </div>
            </dl>
          </div>

          <div className="creator-story-column">
            <header>
              <p className="page-eyebrow">PENCIPTA GALUNG</p>
              <h2>Merancang pengalaman musik yang lebih mudah diakses bersama.</h2>
              <p>
                Galung berangkat dari gagasan untuk menghadirkan pengalaman belajar dan bermain
                angklung yang lebih visual, kolaboratif, dan inklusif.
              </p>
            </header>

            <div className="creator-tabs" role="tablist" aria-label="Profil pencipta">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "cerita"}
                aria-controls="creator-panel-cerita"
                onClick={() => setTab("cerita")}
              >
                Cerita Galung
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "peran"}
                aria-controls="creator-panel-peran"
                onClick={() => setTab("peran")}
              >
                Pendekatan
              </button>
            </div>

            <div className="creator-tab-panel">
              {tab === "cerita" ? (
                <div id="creator-panel-cerita" role="tabpanel" className="creator-tab-content">
                  <h3>Berawal dari kebutuhan untuk bermain bersama</h3>
                  <p>
                    Gagasan Galung muncul pada 2022, dari keinginan untuk membantu pemain angklung
                    memahami peran, ritme, dan momen bermain melalui petunjuk visual yang mudah
                    diikuti.
                  </p>
                  <p>
                    Prinsipnya sederhana: teknologi seharusnya membantu orang lebih fokus pada
                    musik, interaksi, dan rasa percaya diri saat tampil bersama.
                  </p>
                </div>
              ) : (
                <div id="creator-panel-peran" role="tabpanel" className="creator-tab-content">
                  <h3>Dirancang untuk kejelasan dan kebersamaan</h3>
                  <p>
                    Galung mengutamakan instruksi yang jelas, pengalaman yang tenang, dan ruang
                    belajar yang dapat digunakan oleh beragam kemampuan pemain.
                  </p>
                  <p>
                    Setiap pengembangan diarahkan untuk memperkuat kolaborasi ansambel, bukan
                    menambah kerumitan pada proses bermusik.
                  </p>
                </div>
              )}
            </div>

            <blockquote className="creator-quote">
              <p>
                “Musik terasa paling kuat ketika setiap orang punya ruang untuk ikut memainkan
                bagiannya.”
              </p>
              <footer>— Ardian Sumarwan</footer>
            </blockquote>

            <div className="creator-actions">
              <Link className="creator-contact-link" href="/contact">
                Hubungi tim Galung <span aria-hidden="true">↗</span>
              </Link>
              <Link className="creator-secondary-link" href="/products">
                Jelajahi Galung
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
