import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  createAdminClient,
  requireOwnedBusiness,
  requireUser,
} from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  if (req.method !== "POST" && req.method !== "DELETE") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const auth = await requireUser(req);
    if ("error" in auth) {
      return errorResponse(auth.error, auth.status);
    }

    const body = await req.json().catch(() => ({}));
    const businessId = String(body.businessId ?? body.business_id ?? "").trim();
    if (!businessId) {
      return errorResponse("businessId is required", 400);
    }

    const adminClient = createAdminClient();
    const owned = await requireOwnedBusiness(adminClient, businessId, auth.user.id);
    if ("error" in owned) {
      return errorResponse(owned.error, owned.status);
    }

    // Best-effort cleanup of stored brand logos under {user.id}/{businessId}
    const prefix = `${auth.user.id}/${businessId}`;
    const { data: files, error: listErr } = await adminClient.storage
      .from("brand-logos")
      .list(prefix);

    if (!listErr && Array.isArray(files) && files.length > 0) {
      const paths = files.map((f) => `${prefix}/${f.name}`);
      const { error: removeErr } = await adminClient.storage
        .from("brand-logos")
        .remove(paths);
      if (removeErr) {
        console.error("[delete-business] Logo cleanup failed:", removeErr.message);
      }
    }

    // Deleting the business cascades all child rows (reviews, analysis, summaries, insights, etc.)
    const { error: deleteErr } = await adminClient
      .from("businesses")
      .delete()
      .eq("id", businessId)
      .eq("owner_id", auth.user.id);

    if (deleteErr) {
      return errorResponse(`Failed to delete business: ${deleteErr.message}`, 500);
    }

    return jsonResponse({ deleted: true, business_id: businessId });
  } catch (err) {
    console.error("[delete-business] Unexpected error:", err);
    return errorResponse("Failed to delete business", 500);
  }
});
