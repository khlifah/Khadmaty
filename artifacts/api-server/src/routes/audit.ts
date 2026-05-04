import { Router } from "express";
import { db, profilesTable, auditLogsTable } from "../lib/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { page = "1", limit = "50" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const [rows, [{ total }]] = await Promise.all([
      db.select({ log: auditLogsTable, admin: profilesTable })
        .from(auditLogsTable)
        .leftJoin(profilesTable, eq(auditLogsTable.adminId, profilesTable.id))
        .orderBy(desc(auditLogsTable.createdAt))
        .limit(limitNum)
        .offset((pageNum - 1) * limitNum),
      db.select({ total: count() }).from(auditLogsTable),
    ]);

    const mapped = rows.map(({ log, admin }) => {
      const { passwordHash: _, ...safeAdmin } = admin ?? {} as typeof profilesTable.$inferSelect;
      return {
        id: log.id, adminId: log.adminId, actionType: log.actionType,
        targetTable: log.targetTable, targetId: log.targetId,
        description: log.description, createdAt: log.createdAt,
        admin: admin ? { ...safeAdmin } : null,
      };
    });

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list audit logs");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
