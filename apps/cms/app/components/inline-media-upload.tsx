"use client";

import { useRef, useState } from "react";

export type UploadedImage = {
  id: string;
  filename: string;
  url: string | null;
  altText: string | null;
};

export function InlineMediaUpload({
  onUploaded,
  onError,
}: {
  onUploaded: (media: UploadedImage) => void;
  onError?: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const altInput = useRef<HTMLInputElement>(null);

  async function upload() {
    const file = fileInput.current?.files?.[0];
    if (!(file instanceof File) || !file.size) return;
    const form = new FormData();
    form.set("file", file);
    form.set("altText", altInput.current?.value ?? "");
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/media", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) {
        const error = data.error ?? "Foto gagal diunggah.";
        setMessage(error);
        onError?.(error);
        return;
      }
      onUploaded(data.media);
      if (fileInput.current) fileInput.current.value = "";
      if (altInput.current) altInput.current.value = "";
      setMessage("Foto siap dipakai.");
    } catch {
      const error = "Layanan upload tidak tersedia.";
      setMessage(error);
      onError?.(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="inline-media-upload">
      <label>
        Upload foto dari perangkat
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" />
      </label>
      <label>
        Alt text
        <input ref={altInput} maxLength={500} placeholder="Deskripsikan isi foto" />
      </label>
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => void upload()}
      >
        {pending ? "Mengunggah…" : "Browse & upload"}
      </button>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
