import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) throw new Error("SUPABASE_URL dan SUPABASE_SECRET_KEY wajib tersedia di server.");
  return createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

export const publicMediaBucket =
  process.env.SUPABASE_PUBLIC_MEDIA_BUCKET ?? "public-media";
export const privateMediaBucket =
  process.env.SUPABASE_PRIVATE_MEDIA_BUCKET ?? "private-media";
