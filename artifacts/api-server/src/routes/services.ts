import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { category, isActive, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    let query = supabase
      .from("services")
      .select("*, providers!services_provider_id_fkey(*, profiles!providers_user_id_fkey(*))", { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (category) query = query.eq("category", category);
    if (isActive !== undefined) query = query.eq("is_active", isActive === "true");

    const { data, error, count } = await query;
    if (error) throw error;

    const mapped = (data ?? []).map((s: Record<string, unknown>) => {
      const provider = (s.providers ?? {}) as Record<string, unknown>;
      const profile = (provider.profiles ?? {}) as Record<string, unknown>;
      return {
        id: s.id,
        providerId: s.provider_id,
        title: s.title,
        description: s.description,
        price: s.price,
        category: s.category,
        imageUrl: s.image_url,
        isActive: s.is_active,
        createdAt: s.created_at,
        provider: {
          id: provider.id,
          userId: provider.user_id,
          profession: provider.profession,
          bio: provider.bio,
          experienceYears: provider.experience_years,
          verificationStatus: provider.verification_status,
          ratingAvg: provider.rating_avg,
          createdAt: provider.created_at,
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
        },
      };
    });

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list services");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:serviceId/toggle-active", async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { isActive } = req.body;

    const { error } = await supabase
      .from("services")
      .update({ is_active: isActive })
      .eq("id", serviceId);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      action_type: isActive ? "enable_service" : "disable_service",
      target_table: "services",
      target_id: serviceId,
      description: `Service ${isActive ? "enabled" : "disabled"}`,
    });

    res.json({ success: true, message: `Service ${isActive ? "enabled" : "disabled"}` });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle service");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
