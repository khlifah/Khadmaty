import { Router } from "express";
import { db, profilesTable, providersTable, customersTable, servicesTable, ordersTable, reportsTable } from "../lib/db";
import { eq, count } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [[totalCustomers], [totalProviders], [pendingProviders], [approvedProviders], [rejectedProviders], [totalServices], [activeServices], [totalOrders], [pendingOrders], [completedOrders], [openReports]] = await Promise.all([
      db.select({ count: count() }).from(customersTable),
      db.select({ count: count() }).from(providersTable),
      db.select({ count: count() }).from(providersTable).where(eq(providersTable.verificationStatus, "pending")),
      db.select({ count: count() }).from(providersTable).where(eq(providersTable.verificationStatus, "approved")),
      db.select({ count: count() }).from(providersTable).where(eq(providersTable.verificationStatus, "rejected")),
      db.select({ count: count() }).from(servicesTable),
      db.select({ count: count() }).from(servicesTable).where(eq(servicesTable.isActive, true)),
      db.select({ count: count() }).from(ordersTable),
      db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending")),
      db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "completed")),
      db.select({ count: count() }).from(reportsTable).where(eq(reportsTable.status, "open")),
    ]);

    res.json({
      totalUsers: Number(totalCustomers.count) + Number(totalProviders.count),
      totalCustomers: Number(totalCustomers.count),
      totalProviders: Number(totalProviders.count),
      pendingProviders: Number(pendingProviders.count),
      approvedProviders: Number(approvedProviders.count),
      rejectedProviders: Number(rejectedProviders.count),
      totalServices: Number(totalServices.count),
      activeServices: Number(activeServices.count),
      totalOrders: Number(totalOrders.count),
      pendingOrders: Number(pendingOrders.count),
      completedOrders: Number(completedOrders.count),
      openReports: Number(openReports.count),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
