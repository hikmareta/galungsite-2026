const modules = [
  ["Pages", "Kelola halaman dan susunan section"],
  ["Menus", "Atur navigasi dan submenu"],
  ["Articles", "Berita, artikel, kategori, dan tag"],
  ["Media Library", "Gambar, video, dan dokumen"],
  ["Translations", "Konten Bahasa Indonesia dan Inggris"],
  ["Settings", "SEO, identitas, dan konfigurasi website"],
];

export default function DashboardPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "250px 1fr" }}>
      <aside style={{ background: "#173d52", color: "white", padding: 28 }}>
        <div style={{ fontSize: 23, fontWeight: 800, letterSpacing: 2 }}>GALUNG</div>
        <p style={{ color: "#b8d0d9", fontSize: 12, letterSpacing: 1 }}>CONTENT MANAGEMENT</p>
        <hr style={{ borderColor: "#426174", margin: "28px 0" }} />
        {[
          "Overview",
          "Pages",
          "Menus",
          "Articles",
          "Media Library",
          "Translations",
          "Users",
          "Settings",
        ].map((item) => (
          <div key={item} style={{ padding: "12px 8px", borderRadius: 8 }}>
            {item}
          </div>
        ))}
      </aside>
      <section style={{ padding: "40px clamp(20px, 5vw, 64px)" }}>
        <p style={{ color: "#168b78", fontWeight: 700, letterSpacing: 1 }}>ADMINISTRATION</p>
        <h1 style={{ fontSize: 36, marginBottom: 8 }}>Dashboard</h1>
        <p style={{ color: "#627681" }}>
          Selamat datang di pusat pengelolaan konten Galung. {appConfig.cmsUrl}
        </p>
        <Button aria-label="Status CMS">CMS lokal</Button>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 16,
            margin: "32px 0",
          }}
        >
          {[
            ["Pages", "0"],
            ["Articles", "0"],
            ["Published", "0"],
            ["Drafts", "0"],
          ].map(([label, value]) => (
            <article
              key={label}
              style={{
                background: "white",
                padding: 22,
                borderRadius: 14,
                border: "1px solid #e3e9ec",
              }}
            >
              <div style={{ color: "#627681", fontSize: 14 }}>{label}</div>
              <div style={{ fontSize: 32, fontWeight: 700, marginTop: 8 }}>{value}</div>
            </article>
          ))}
        </div>
        <h2>Content modules</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {modules.map(([title, description]) => (
            <article
              key={title}
              style={{
                background: "white",
                padding: 22,
                borderRadius: 14,
                border: "1px solid #e3e9ec",
              }}
            >
              <h3 style={{ marginTop: 0 }}>{title}</h3>
              <p style={{ color: "#627681", lineHeight: 1.6 }}>{description}</p>
            </article>
          ))}
        </div>
        <p style={{ marginTop: 32, color: "#8a989f", fontSize: 13 }}>
          Starter UI only — authentication, database, and content operations will be added in the
          next implementation phase.
        </p>
      </section>
    </main>
  );
}
import { appConfig } from "@galung/config";
import { Button } from "@galung/ui";
