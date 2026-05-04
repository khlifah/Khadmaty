import { Router } from "express";
import { db, profilesTable, providersTable, servicesTable, ordersTable, auditLogsTable } from "../lib/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    let query = db
      .select({
        provider: providersTable,
        profile: profilesTable,
      })
      .from(providersTable)
      .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
      .orderBy(desc(providersTable.createdAt))
      .limit(limitNum)
      .offset((pageNum - 1) * limitNum);

    const [rows, [{ total }]] = await Promise.all([
      status ? query.where(eq(providersTable.verificationStatus, status as "pending" | "approved" | "rejected")) : query,
      db.select({ total: count() }).from(providersTable),
    ]);

    const mapped = rows.map(({ provider, profile }) => {
      const { passwordHash: _, ...safeProfile } = profile;
      return {
        id: provider.id, userId: provider.userId, profession: provider.profession,
        bio: provider.bio, experienceYears: provider.experienceYears,
        verificationStatus: provider.verificationStatus, ratingAvg: provider.ratingAvg,
        createdAt: provider.createdAt,
        profile: { ...safeProfile },
      };
    });

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list providers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:providerId", async (req, res) => {
  try {
    const { providerId } = req.params;
    const [row] = await db
      .select({ provider: providersTable, profile: profilesTable })
      .from(providersTable)
      .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
      .where(eq(providersTable.id, providerId))
      .limit(1);

    if (!row) return res.status(404).json({ error: "Provider not found" });

    const services = await db.select().from(servicesTable).where(eq(servicesTable.providerId, providerId));
    const [{ total: totalOrders }] = await db.select({ total: count() }).from(ordersTable).where(eq(ordersTable.providerId, providerId));

    const { passwordHash: _, ...safeProfile } = row.profile;
    res.json({
      id: row.provider.id, userId: row.provider.userId, profession: row.provider.profession,
      bio: row.provider.bio, experienceYears: row.provider.experienceYears,
      verificationStatus: row.provider.verificationStatus, ratingAvg: row.provider.ratingAvg,
      createdAt: row.provider.createdAt, profile: safeProfile,
      services, totalOrders: Number(totalOrders), totalReviews: 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:providerId/approve", async (req, res) => {
  try {
    const { providerId } = req.params;
    const { notes } = req.body ?? {};
    await db.update(providersTable).set({ verificationStatus: "approved" }).where(eq(providersTable.id, providerId));
    await db.insert(auditLogsTable).values({
      actionType: "approve_provider", targetTable: "providers", targetId: providerId,
      description: `Provider approved${notes ? `: ${notes}` : ""}`,
    });
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to approve provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:providerId/reject", async (req, res) => {
  try {
    const { providerId } = req.params;
    const { notes } = req.body ?? {};
    await db.update(providersTable).set({ verificationStatus: "rejected" }).where(eq(providersTable.id, providerId));
    await db.insert(auditLogsTable).values({
      actionType: "reject_provider", targetTable: "providers", targetId: providerId,
      description: `Provider rejected${notes ? `: ${notes}` : ""}`,
    });
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to reject provider");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
