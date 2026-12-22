import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function createAdminClient(): SupabaseClient {
  return createClient(
    requireEnv("SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export function createUserClient(req: Request): SupabaseClient {
  const authHeader = req.headers.get("Authorization") ?? "";
  return createClient(
    requireEnv("SUPABASE_URL"),
    requireEnv("SUPABASE_ANON_KEY"),
    {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export async function requireUser(
  req: Request,
): Promise<{ user: User; userClient: SupabaseClient } | { error: string; status: number }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { error: "Missing Authorization header", status: 401 };
  }

  const userClient = createUserClient(req);
  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) {
    return { error: "Invalid or expired session token", status: 401 };
  }

  return { user: data.user, userClient };
}

export interface OwnedBusiness {
  id: string;
  owner_id: string;
  place_id: string;
  name: string;
  address: string;
  locality: string | null;
  city: string | null;
  category: "cafe" | "salon" | "clinic" | "gym" | "retail";
  google_rating: number | null;
  google_review_count: number;
  logo_url: string | null;
}

export async function requireOwnedBusiness(
  adminClient: SupabaseClient,
  businessId: string,
  userId: string,
): Promise<{ business: OwnedBusiness } | { error: string; status: number }> {
  const { data, error } = await adminClient
    .from("businesses")
    .select("id, owner_id, place_id, name, address, locality, city, category, google_rating, google_review_count, logo_url")
    .eq("id", businessId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    return { error: error.message, status: 500 };
  }
  if (!data) {
    return { error: "Business not found or access denied", status: 404 };
  }
  return { business: data as OwnedBusiness };
}
