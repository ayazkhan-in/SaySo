import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BackendModeInfo } from "@/types/sayso";

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? "";
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  "";

function isUsableValue(value: string): boolean {
  if (!value) return false;
  const lower = value.toLowerCase();
  return (
    !lower.includes("your-project") &&
    !lower.includes("your_supabase") &&
    !lower.includes("placeholder") &&
    !lower.includes("example.supabase.co")
  );
}

export const isSupabaseConfigured: boolean =
  isUsableValue(rawUrl) && isUsableValue(rawAnonKey) && rawUrl.startsWith("http");

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getBackendMode(): BackendModeInfo {
  if (isSupabaseConfigured && supabase !== null) {
    return {
      mode: "supabase",
      supabaseConfigured: true,
    };
  }
  return {
    mode: "local_demo",
    supabaseConfigured: false,
    reason: "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY",
  };
}
