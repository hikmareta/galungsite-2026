export function publicSaveFeedback(data: unknown, successMessage: string) {
  if (
    data &&
    typeof data === "object" &&
    "revalidation" in data &&
    data.revalidation &&
    typeof data.revalidation === "object" &&
    "ok" in data.revalidation &&
    data.revalidation.ok === false
  ) {
    return `${successMessage} Website publik belum diperbarui. Periksa koneksi revalidation atau coba simpan ulang.`;
  }
  return successMessage;
}
