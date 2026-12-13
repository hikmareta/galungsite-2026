import { ImageResponse } from "next/og";

export const alt = "Galung.id sedang menyiapkan pengalaman digital baru";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "72px 82px",
        color: "#063f32",
        background: "linear-gradient(125deg, #faf7ef 0%, #faf7ef 53%, #f4ebdd 100%)",
        fontFamily: "Georgia, serif",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 520,
          height: 520,
          right: -120,
          top: -175,
          border: "1px solid #d6a64b44",
          borderRadius: 260,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 430,
          height: 430,
          right: -75,
          top: -130,
          border: "1px solid #d6a64b33",
          borderRadius: 215,
        }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 15, marginBottom: 68 }}>
        <div
          style={{
            display: "flex",
            width: 48,
            height: 48,
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid #b98a3c",
            borderRadius: 24,
            fontSize: 34,
          }}
        >
          G
        </div>
        <div style={{ display: "flex", fontSize: 29, letterSpacing: -1 }}>
          galung<span style={{ color: "#b98a3c" }}>.id</span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 23,
          color: "#0b5b43",
          fontFamily: "Arial, sans-serif",
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        <span style={{ width: 9, height: 9, borderRadius: 5, background: "#d6a64b" }} />
        DALAM PENGEMBANGAN
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 63,
          lineHeight: 1.14,
          letterSpacing: -2,
        }}
      >
        <span>Website Galung.id</span>
        <span style={{ color: "#b98a3c", fontStyle: "italic" }}>Sedang dalam</span>
        <span>Masa Pengembangan</span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          marginTop: 37,
          color: "#6d8175",
          fontFamily: "Arial, sans-serif",
          fontSize: 17,
        }}
      >
        <span style={{ width: 43, height: 1, background: "#b98a3c" }} />
        Sebuah pengalaman baru sedang disiapkan.
      </div>
    </div>,
    size,
  );
}
