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
      .from("orders")
      .select(`
        *,
        customer_profile:profiles!orders_customer_id_fkey(*),
        provider_profile:profiles!orders_provider_id_fkey(*),
        services(id, title, category)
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

    const mapped = (data ?? []).map((o: Record<string, unknown>) => {
      const customerProfile = (o.customer_profile ?? {}) as Record<string, unknown>;
      const providerProfile = (o.provider_profile ?? {}) as Record<string, unknown>;
      const service = (o.services ?? {}) as Record<string, unknown>;
      return {
        id: o.id,
        customerId: o.customer_id,
        providerId: o.provider_id,
        serviceId: o.service_id,
        status: o.status,
        requestedDate: o.requested_date,
        address: o.address,
        notes: o.notes,
        totalPrice: o.total_price,
        createdAt: o.created_at,
        customer: mapProfile(customerProfile),
        provider: mapProfile(providerProfile),
        service: {
          id: service.id,
          title: service.title,
          category: service.category,
        },
      };
    });

    res.json({ data: mapped, total: count ?? 0, page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
