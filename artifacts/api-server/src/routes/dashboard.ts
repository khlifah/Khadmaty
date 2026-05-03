import { Router } from "express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [
      { count: totalCustomers },
      { count: totalProviders },
      { count: pendingProviders },
      { count: approvedProviders },
      { count: rejectedProviders },
      { count: totalServices },
      { count: activeServices },
      { count: totalOrders },
      { count: pendingOrders },
      { count: completedOrders },
      { count: openReports },
    ] = await Promise.all([
      supabase.from("customers").select("*", { count: "exact", head: true }),
      supabase.from("providers").select("*", { count: "exact", head: true }),
      supabase.from("providers").select("*", { count: "exact", head: true }).eq("verification_status", "pending"),
      supabase.from("providers").select("*", { count: "exact", head: true }).eq("verification_status", "approved"),
      supabase.from("providers").select("*", { count: "exact", head: true }).eq("verification_status", "rejected"),
      supabase.from("services").select("*", { count: "exact", head: true }),
      supabase.from("services").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("orders").select("*", { count: "exact", head: true }),
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "completed"),
      supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "open"),
    ]);

    const totalUsers = (totalCustomers ?? 0) + (totalProviders ?? 0);

    res.json({
      totalUsers,
      totalCustomers: totalCustomers ?? 0,
      totalProviders: totalProviders ?? 0,
      pendingProviders: pendingProviders ?? 0,
      approvedProviders: approvedProviders ?? 0,
      rejectedProviders: rejectedProviders ?? 0,
      totalServices: totalServices ?? 0,
      activeServices: activeServices ?? 0,
      totalOrders: totalOrders ?? 0,
      pendingOrders: pendingOrders ?? 0,
      completedOrders: completedOrders ?? 0,
      openReports: openReports ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
