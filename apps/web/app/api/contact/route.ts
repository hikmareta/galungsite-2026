import { NextResponse } from "next/server";
import { db } from "@galung/database";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanText = (value: string) =>
  value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 20_000)
    return NextResponse.json({ error: "Pesan terlalu besar." }, { status: 413 });
  const rawBody = await request.text();
  if (rawBody.length > 20_000)
    return NextResponse.json({ error: "Pesan terlalu besar." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Form tidak valid." }, { status: 400 });
  const payload = body as Record<string, unknown>;
  if (typeof payload.website === "string" && payload.website.trim()) {
    return NextResponse.json({ ok: true });
  }
  const allowed = new Set(["name", "email", "subject", "message", "consent", "website"]);
  if (Object.keys(payload).some((key) => !allowed.has(key)))
    return NextResponse.json({ error: "Form berisi field yang tidak dikenali." }, { status: 400 });
  if (
    typeof payload.name !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.subject !== "string" ||
    typeof payload.message !== "string"
  ) {
    return NextResponse.json(
      { error: "Nama, email, subjek, dan pesan wajib diisi." },
      { status: 400 },
    );
  }
  const name = cleanText(payload.name);
  const email = cleanText(payload.email).toLowerCase();
  const subject = cleanText(payload.subject);
  const message = cleanText(payload.message);
  if (name.length < 2 || name.length > 120)
    return NextResponse.json({ error: "Nama harus berisi 2–120 karakter." }, { status: 400 });
  if (email.length > 254 || !emailPattern.test(email))
    return NextResponse.json({ error: "Alamat email tidak valid." }, { status: 400 });
  if (subject.length < 2 || subject.length > 160)
    return NextResponse.json({ error: "Subjek harus berisi 2–160 karakter." }, { status: 400 });
  if (message.length < 10 || message.length > 5000)
    return NextResponse.json({ error: "Pesan harus berisi 10–5000 karakter." }, { status: 400 });
  if (payload.consent !== true)
    return NextResponse.json(
      { error: "Persetujuan penggunaan data diperlukan untuk mengirim pesan." },
      { status: 400 },
    );
  const accepted = await db.$transaction(
    async (tx) => {
      const recentSubmissions = await tx.contactSubmission.count({
        where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
      });
      if (recentSubmissions >= 3) return false;
      await tx.contactSubmission.create({
        data: { name, email, subject, message, consent: true },
      });
      return true;
    },
    { isolationLevel: "Serializable", maxWait: 10_000, timeout: 15_000 },
  );
  if (!accepted) {
    return NextResponse.json(
      { error: "Batas pengiriman pesan tercapai. Silakan coba kembali nanti." },
      { status: 429, headers: { "retry-after": "3600" } },
    );
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
