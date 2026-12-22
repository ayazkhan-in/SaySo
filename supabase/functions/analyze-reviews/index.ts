import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  analyzeReviewBatch,
  persistAnalysisAndRefreshInsights,
} from "../_shared/sentiment.ts";
import {
  createAdminClient,
  requireOwnedBusiness,
  requireUser,
} from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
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

    const limit = Math.max(1, Math.min(25, Number(body.limit ?? 25) || 25));

    const adminClient = createAdminClient();
    const owned = await requireOwnedBusiness(adminClient, businessId, auth.user.id);
    if ("error" in owned) {
      return errorResponse(owned.error, owned.status);
    }

    const { data: unanalyzed, error: fetchErr } = await adminClient
      .from("reviews")
      .select("id, rating, text")
      .eq("business_id", businessId)
      .is("analyzed_at", null)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(limit);

    if (fetchErr) {
      return errorResponse(`Failed to fetch reviews: ${fetchErr.message}`, 500);
    }

    if (!unanalyzed || unanalyzed.length === 0) {
      return jsonResponse({
        business_id: businessId,
        analyzed_count: 0,
        remaining_count: 0,
      });
    }

    const analyses = await analyzeReviewBatch(
      unanalyzed.map((r) => ({
        id: String(r.id),
        rating: Number(r.rating),
        text: String(r.text ?? ""),
      })),
    );

    const analyzedCount = await persistAnalysisAndRefreshInsights(
      adminClient,
      businessId,
      analyses,
    );

    const { count: remainingCount } = await adminClient
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .is("analyzed_at", null);

    return jsonResponse({
      business_id: businessId,
      analyzed_count: analyzedCount,
      remaining_count: remainingCount ?? 0,
    });
  } catch (err) {
    console.error("[analyze-reviews] Unexpected error:", err);
    return errorResponse("Failed to analyze reviews", 500);
  }
});
