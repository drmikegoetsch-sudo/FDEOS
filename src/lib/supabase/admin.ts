import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, getServiceRoleKey } from "@/lib/env";
import type { Database } from "@/lib/database.types";

/**
 * Service-role client. Bypasses RLS. SERVER ONLY — guarded by `server-only`.
 * Used by the PRD generation route handler and any trusted server-side load
 * that must read the full derivation chain regardless of policy.
 */
export function createAdminClient() {
  return createClient<Database>(SUPABASE_URL, getServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
