"use client";

// Shared by the Indonesian and English static contact routes.
import { useState } from "react";

type FieldErrors = Partial<Record<"name" | "email" | "subject" | "message" | "consent", string>>;

export function ContactForm({ locale }: { locale: "id" | "en" }) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const isId = locale === "id";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      subject: String(data.get("subject") ?? ""),
      message: String(data.get("message") ?? ""),
      consent: data.get("consent") === "on",
      website: String(data.get("website") ?? ""),
    };
    const nextErrors: FieldErrors = {};
    if (payload.name.trim().length < 2)
      nextErrors.name = isId
        ? "Masukkan nama minimal 2 karakter."
        : "Enter a name with at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim()))
      nextErrors.email = isId ? "Alamat email tidak valid." : "Enter a valid email address.";
    if (payload.subject.trim().length < 2)
      nextErrors.subject = isId ? "Masukkan subjek pesan." : "Enter a subject.";
    if (payload.message.trim().length < 10)
      nextErrors.message = isId
        ? "Pesan minimal 10 karakter."
        : "Message must be at least 10 characters.";
    if (!payload.consent)
      nextErrors.consent = isId
        ? "Persetujuan diperlukan untuk mengirim pesan."
        : "Consent is required to send this message.";
    setErrors(nextErrors);
    setNotice("");
    setSuccess(false);
    if (Object.keys(nextErrors).length) return;

    setPending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setNotice(
          result.error ?? (isId ? "Pesan gagal dikirim." : "Your message could not be sent."),
        );
        return;
      }
      setSuccess(true);
      setNotice(
        isId
          ? "Terima kasih. Pesan Anda sudah diterima tim Galung."
          : "Thank you. Your message has been received by the Galung team.",
      );
      form.reset();
      setErrors({});
    } catch {
      setNotice(
        isId
          ? "Layanan sedang tidak tersedia. Coba lagi nanti."
          : "The service is unavailable. Please try again later.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <label className="field-control">
        {isId ? "Nama" : "Name"}
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
          onChange={() => setErrors((current) => ({ ...current, name: undefined }))}
        />
        {errors.name && (
          <span className="field-error" id="contact-name-error">
            {errors.name}
          </span>
        )}
      </label>
      <label className="field-control">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          onChange={() => setErrors((current) => ({ ...current, email: undefined }))}
        />
        {errors.email && (
          <span className="field-error" id="contact-email-error">
            {errors.email}
          </span>
        )}
      </label>
      <label className="field-control">
        {isId ? "Subjek" : "Subject"}
        <input
          name="subject"
          required
          maxLength={160}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? "contact-subject-error" : undefined}
          onChange={() => setErrors((current) => ({ ...current, subject: undefined }))}
        />
        {errors.subject && (
          <span className="field-error" id="contact-subject-error">
            {errors.subject}
          </span>
        )}
      </label>
      <label className="field-control">
        {isId ? "Pesan" : "Message"}
        <textarea
          name="message"
          rows={6}
          required
          minLength={10}
          maxLength={5000}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          onChange={() => setErrors((current) => ({ ...current, message: undefined }))}
        />
        {errors.message && (
          <span className="field-error" id="contact-message-error">
            {errors.message}
          </span>
        )}
      </label>
      <label className="contact-consent">
        <input
          name="consent"
          type="checkbox"
          required
          aria-invalid={Boolean(errors.consent)}
          aria-describedby={errors.consent ? "contact-consent-error" : undefined}
          onChange={() => setErrors((current) => ({ ...current, consent: undefined }))}
        />
        <span>
          {isId
            ? "Saya setuju Galung menggunakan informasi ini untuk menanggapi pesan saya."
            : "I agree that Galung may use this information to respond to my message."}
        </span>
      </label>
      {errors.consent && (
        <span className="field-error" id="contact-consent-error">
          {errors.consent}
        </span>
      )}
      <label className="contact-honeypot" aria-hidden="true" tabIndex={-1}>
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="ui-button ui-button-primary" disabled={pending}>
        {pending ? (isId ? "Mengirim…" : "Sending…") : isId ? "Kirim pesan" : "Send message"}
      </button>
      {notice && (
        <p
          className={`contact-form-notice ${success ? "contact-form-success" : "contact-form-error"}`}
          role={success ? "status" : "alert"}
          aria-live="polite"
        >
          {notice}
        </p>
      )}
    </form>
  );
}
