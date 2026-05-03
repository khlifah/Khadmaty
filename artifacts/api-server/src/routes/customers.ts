import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/customers", async (req, res) => {
  try {
    const { page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    const { data, error, count } = await supabase
      .from("customers")
      .select("*, profiles!customers_user_id_fkey(*)", { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = (data ?? []).map((c: Record<string, unknown>) => {
      const profile = (c.profiles ?? {}) as Record<string, unknown>;
      return {
        id: c.id,
        userId: c.user_id,
        address: c.address,
        createdAt: c.created_at,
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
    });

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list customers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/users/:userId/toggle-active", async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    const { error } = await supabase
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", userId);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      action_type: isActive ? "activate_user" : "deactivate_user",
      target_table: "profiles",
      target_id: userId,
      description: `User ${isActive ? "activated" : "deactivated"}`,
    });

    res.json({ success: true, message: `User ${isActive ? "activated" : "deactivated"}` });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle user active");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
