export function publicSaveFeedback(data: unknown, successMessage: string) {
  const revalidation =
    data &&
    typeof data === "object" &&
    "revalidation" in data &&
    data.revalidation &&
    typeof data.revalidation === "object" &&
    "ok" in data.revalidation
      ? data.revalidation
      : null;

  if (revalidation?.ok === false) {
    const reason = "reason" in revalidation ? revalidation.reason : "";
    const action =
      reason === "not_configured"
        ? "Website akan menyegarkan data otomatis dalam beberapa detik."
        : reason === "unauthorized"
          ? "Website akan menyegarkan data otomatis dalam beberapa detik."
          : reason === "website_unavailable"
            ? "Website akan menyegarkan data otomatis dalam beberapa detik."
            : "Website akan menyegarkan data otomatis dalam beberapa detik.";
    return `${successMessage} Sinkronisasi cepat sedang tidak tersedia. ${action}`;
  }
  if (revalidation?.ok === true) return `${successMessage} Website publik berhasil diperbarui.`;

  return successMessage;
}
