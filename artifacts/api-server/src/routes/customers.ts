import { Router } from "express";
import { db, profilesTable, customersTable, auditLogsTable } from "../lib/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/customers", async (req, res) => {
  try {
    const { page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const [rows, [{ total }]] = await Promise.all([
      db.select({ customer: customersTable, profile: profilesTable })
        .from(customersTable)
        .innerJoin(profilesTable, eq(customersTable.userId, profilesTable.id))
        .orderBy(desc(customersTable.createdAt))
        .limit(limitNum)
        .offset((pageNum - 1) * limitNum),
      db.select({ total: count() }).from(customersTable),
    ]);

    const mapped = rows.map(({ customer, profile }) => {
      const { passwordHash: _, ...safeProfile } = profile;
      return { id: customer.id, userId: customer.userId, address: customer.address, createdAt: customer.createdAt, profile: safeProfile };
    });

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list customers");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/users/:userId/toggle-active", async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;
    await db.update(profilesTable).set({ isActive }).where(eq(profilesTable.id, userId));
    await db.insert(auditLogsTable).values({
      actionType: isActive ? "activate_user" : "deactivate_user",
      targetTable: "profiles", targetId: userId,
      description: `User ${isActive ? "activated" : "deactivated"}`,
    });
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle user");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
