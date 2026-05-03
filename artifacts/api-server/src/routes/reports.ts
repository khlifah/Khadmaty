import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    let query = supabase
      .from("reports")
      .select(`
        *,
        reporter:profiles!reports_reporter_id_fkey(*),
        target_user:profiles!reports_target_user_id_fkey(*)
      `, { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);

    const { data, error, count } = await query;
    if (error) throw error;

    function mapProfile(p: Record<string, unknown>) {
      return {
        id: p.id,
        fullName: p.full_name,
        email: p.email,
        phone: p.phone,
        role: p.role,
        avatarUrl: p.avatar_url,
        isActive: p.is_active,
        createdAt: p.created_at,
      };
    }

    const mapped = (data ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      reporterId: r.reporter_id,
      targetUserId: r.target_user_id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      adminId: r.admin_id,
      createdAt: r.created_at,
      resolvedAt: r.resolved_at,
      reporter: mapProfile((r.reporter ?? {}) as Record<string, unknown>),
      targetUser: mapProfile((r.target_user ?? {}) as Record<string, unknown>),
    }));

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list reports");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:reportId/resolve", async (req, res) => {
  try {
    const { reportId } = req.params;

    const { error } = await supabase
      .from("reports")
      .update({ status: "resolved", resolved_at: new Date().toISOString() })
      .eq("id", reportId);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      action_type: "resolve_report",
      target_table: "reports",
      target_id: reportId,
      description: "Report resolved by admin",
    });

    res.json({ success: true, message: "Report resolved" });
  } catch (err) {
    req.log.error({ err }, "Failed to resolve report");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
