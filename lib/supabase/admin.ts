import { createClient } from "@supabase/supabase-js";

// Service-role client for server-side operations (API routes)
// This bypasses RLS - only use in server-side code
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error("supabaseUrl is required. Set NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL environment variable.");
  }

  if (!supabaseServiceKey) {
    throw new Error("supabaseServiceKey is required. Set SUPABASE_SERVICE_ROLE_KEY environment variable.");
  }

  return createClient(supabaseUrl, supabaseServiceKey);
}
