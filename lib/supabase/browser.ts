import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";
import { getSupabasePublicEnv } from "./public-env";

export function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createBrowserClient<Database>(url, anonKey);
}
