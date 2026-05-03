import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { page = "1", limit = "50" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    const { data, error, count } = await supabase
      .from("audit_logs")
      .select("*, profiles!audit_logs_admin_id_fkey(*)", { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = (data ?? []).map((a: Record<string, unknown>) => {
      const profile = (a.profiles ?? null) as Record<string, unknown> | null;
      return {
        id: a.id,
        adminId: a.admin_id,
        actionType: a.action_type,
        targetTable: a.target_table,
        targetId: a.target_id,
        description: a.description,
        createdAt: a.created_at,
        admin: profile
          ? {
              id: profile.id,
              fullName: profile.full_name,
              email: profile.email,
              phone: profile.phone,
              role: profile.role,
              avatarUrl: profile.avatar_url,
              isActive: profile.is_active,
              createdAt: profile.created_at,
            }
          : null,
      };
    });

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list audit logs");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
