import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

function mapProvider(p: Record<string, unknown>, profile: Record<string, unknown>) {
  return {
    id: p.id,
    userId: p.user_id,
    profession: p.profession,
    bio: p.bio,
    experienceYears: p.experience_years,
    verificationStatus: p.verification_status,
    ratingAvg: p.rating_avg,
    createdAt: p.created_at,
    profile: {
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      avatarUrl: profile.avatar_url,
      isActive: profile.is_active,
      createdAt: profile.created_at,
    },
  };
}

router.get("/", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    let query = supabase
      .from("providers")
      .select("*, profiles!providers_user_id_fkey(*)", { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("verification_status", status);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const mapped = (data ?? []).map((p: Record<string, unknown>) => {
      const profile = (p.profiles ?? {}) as Record<string, unknown>;
      return mapProvider(p, profile);
    });

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list providers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:providerId", async (req, res) => {
  try {
    const { providerId } = req.params;

    const { data: provider, error } = await supabase
      .from("providers")
      .select("*, profiles!providers_user_id_fkey(*)")
      .eq("id", providerId)
      .single();

    if (error || !provider) {
      return res.status(404).json({ error: "Provider not found" });
    }

    const { data: services } = await supabase
      .from("services")
      .select("*")
      .eq("provider_id", providerId);

    const { count: totalOrders } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("provider_id", providerId);

    const { count: totalReviews } = await supabase
      .from("reviews")
      .select("*", { count: "exact", head: true })
      .eq("provider_id", providerId);

    const profile = (provider.profiles ?? {}) as Record<string, unknown>;
    const mapped = {
      ...mapProvider(provider as Record<string, unknown>, profile),
      services: (services ?? []).map((s: Record<string, unknown>) => ({
        id: s.id,
        providerId: s.provider_id,
        title: s.title,
        description: s.description,
        price: s.price,
        category: s.category,
        imageUrl: s.image_url,
        isActive: s.is_active,
        createdAt: s.created_at,
      })),
      totalOrders: totalOrders ?? 0,
      totalReviews: totalReviews ?? 0,
    };

    res.json(mapped);
  } catch (err) {
    req.log.error({ err }, "Failed to get provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:providerId/approve", async (req, res) => {
  try {
    const { providerId } = req.params;
    const { notes } = req.body ?? {};

    const { error } = await supabase
      .from("providers")
      .update({ verification_status: "approved" })
      .eq("id", providerId);

    if (error) throw error;

    await supabase.from("provider_verifications").insert({
      provider_id: providerId,
      status: "approved",
      notes: notes ?? null,
    });

    await supabase.from("audit_logs").insert({
      action_type: "approve_provider",
      target_table: "providers",
      target_id: providerId,
      description: `Provider approved${notes ? `: ${notes}` : ""}`,
    });

    res.json({ success: true, message: "Provider approved" });
  } catch (err) {
    req.log.error({ err }, "Failed to approve provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:providerId/reject", async (req, res) => {
  try {
    const { providerId } = req.params;
    const { notes } = req.body ?? {};

    const { error } = await supabase
      .from("providers")
      .update({ verification_status: "rejected" })
      .eq("id", providerId);

    if (error) throw error;

    await supabase.from("provider_verifications").insert({
      provider_id: providerId,
      status: "rejected",
      notes: notes ?? null,
    });

    await supabase.from("audit_logs").insert({
      action_type: "reject_provider",
      target_table: "providers",
      target_id: providerId,
      description: `Provider rejected${notes ? `: ${notes}` : ""}`,
    });

    res.json({ success: true, message: "Provider rejected" });
  } catch (err) {
    req.log.error({ err }, "Failed to reject provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
