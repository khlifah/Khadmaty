import { Router } from "express";
import { db, profilesTable, reportsTable, auditLogsTable } from "../lib/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const rows = await db
      .select({ report: reportsTable })
      .from(reportsTable)
      .orderBy(desc(reportsTable.createdAt))
      .limit(limitNum)
      .offset((pageNum - 1) * limitNum);

    const [{ total }] = await db.select({ total: count() }).from(reportsTable);

    const mapped = await Promise.all(rows.map(async ({ report }) => {
      const [reporter] = await db.select().from(profilesTable).where(eq(profilesTable.id, report.reporterId)).limit(1);
      const [target] = await db.select().from(profilesTable).where(eq(profilesTable.id, report.targetUserId)).limit(1);

      const { passwordHash: _r, ...safeReporter } = reporter ?? {} as typeof profilesTable.$inferSelect;
      const { passwordHash: _t, ...safeTarget } = target ?? {} as typeof profilesTable.$inferSelect;

      return {
        id: report.id, reporterId: report.reporterId, targetUserId: report.targetUserId,
        reason: report.reason, details: report.details, status: report.status,
        resolvedAt: report.resolvedAt, createdAt: report.createdAt,
        reporter: safeReporter, targetUser: safeTarget,
      };
    }));

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list reports");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { reporterId, targetUserId, reason, details } = req.body;
    if (!reporterId || !targetUserId || !reason) return res.status(400).json({ error: "Missing required fields" });
    const [report] = await db.insert(reportsTable).values({ reporterId, targetUserId, reason, details: details ?? null }).returning();
    res.status(201).json(report);
  } catch (err) {
    req.log.error({ err }, "Failed to create report");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:reportId/resolve", async (req, res) => {
  try {
    const { reportId } = req.params;
    await db.update(reportsTable).set({ status: "resolved", resolvedAt: new Date() }).where(eq(reportsTable.id, reportId));
    await db.insert(auditLogsTable).values({
      actionType: "resolve_report", targetTable: "reports", targetId: reportId,
      description: "Report resolved by admin",
    });
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to resolve report");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
