import { Router } from "express";
import { db, profilesTable, providersTable, customersTable, servicesTable, ordersTable } from "../lib/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const rows = await db
      .select({ order: ordersTable, service: servicesTable })
      .from(ordersTable)
      .innerJoin(servicesTable, eq(ordersTable.serviceId, servicesTable.id))
      .orderBy(desc(ordersTable.createdAt))
      .limit(limitNum)
      .offset((pageNum - 1) * limitNum);

    const [{ total }] = await db.select({ total: count() }).from(ordersTable);

    const mapped = await Promise.all(rows.map(async ({ order, service }) => {
      const [customerRow] = await db
        .select({ profile: profilesTable })
        .from(customersTable)
        .innerJoin(profilesTable, eq(customersTable.userId, profilesTable.id))
        .where(eq(customersTable.id, order.customerId))
        .limit(1);

      const [providerRow] = await db
        .select({ profile: profilesTable })
        .from(providersTable)
        .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
        .where(eq(providersTable.id, order.providerId))
        .limit(1);

      const { passwordHash: _c, ...cProfile } = customerRow?.profile ?? {} as typeof profilesTable.$inferSelect;
      const { passwordHash: _p, ...pProfile } = providerRow?.profile ?? {} as typeof profilesTable.$inferSelect;

      return {
        id: order.id, customerId: order.customerId, providerId: order.providerId,
        serviceId: order.serviceId, status: order.status, address: order.address,
        notes: order.notes, totalPrice: order.totalPrice, createdAt: order.createdAt,
        customer: cProfile, provider: pProfile,
        service: { id: service.id, title: service.title, category: service.category },
      };
    }));

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/my", async (req, res) => {
  try {
    const { customerId, providerId, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const condition = customerId
      ? eq(ordersTable.customerId, customerId)
      : providerId
      ? eq(ordersTable.providerId, providerId)
      : undefined;

    if (!condition) return res.status(400).json({ error: "customerId or providerId required" });

    const rows = await db
      .select({ order: ordersTable, service: servicesTable })
      .from(ordersTable)
      .innerJoin(servicesTable, eq(ordersTable.serviceId, servicesTable.id))
      .where(condition)
      .orderBy(desc(ordersTable.createdAt))
      .limit(limitNum)
      .offset((pageNum - 1) * limitNum);

    const [{ total }] = await db.select({ total: count() }).from(ordersTable).where(condition);

    const mapped = await Promise.all(rows.map(async ({ order, service }) => {
      const [customerRow] = await db
        .select({ profile: profilesTable })
        .from(customersTable)
        .innerJoin(profilesTable, eq(customersTable.userId, profilesTable.id))
        .where(eq(customersTable.id, order.customerId))
        .limit(1);

      const [providerRow] = await db
        .select({ profile: profilesTable })
        .from(providersTable)
        .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
        .where(eq(providersTable.id, order.providerId))
        .limit(1);

      const { passwordHash: _c, ...cProfile } = customerRow?.profile ?? {} as typeof profilesTable.$inferSelect;
      const { passwordHash: _p, ...pProfile } = providerRow?.profile ?? {} as typeof profilesTable.$inferSelect;

      return {
        id: order.id, customerId: order.customerId, providerId: order.providerId,
        serviceId: order.serviceId, status: order.status, address: order.address,
        notes: order.notes, totalPrice: order.totalPrice, createdAt: order.createdAt,
        customer: cProfile, provider: pProfile,
        service: { id: service.id, title: service.title, category: service.category },
      };
    }));

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list user orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { customerId, providerId, serviceId, address, notes, totalPrice } = req.body;
    if (!customerId || !providerId || !serviceId) return res.status(400).json({ error: "Missing required fields" });
    const [order] = await db.insert(ordersTable).values({
      customerId, providerId, serviceId,
      address: address ?? null, notes: notes ?? null,
      totalPrice: totalPrice ?? null, status: "pending",
    }).returning();
    res.status(201).json(order);
  } catch (err) {
    req.log.error({ err }, "Failed to create order");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:orderId/status", async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const [updated] = await db.update(ordersTable).set({ status }).where(eq(ordersTable.id, orderId)).returning();
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update order status");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
