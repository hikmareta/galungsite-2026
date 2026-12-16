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
    return `${successMessage} Website publik belum diperbarui. Periksa koneksi revalidation atau coba simpan ulang.`;
  }
  if (revalidation?.ok === true) return `${successMessage} Website publik berhasil diperbarui.`;

  return successMessage;
}
