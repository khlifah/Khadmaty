import { Router } from "express";
import { db, profilesTable, providersTable, servicesTable, auditLogsTable } from "../lib/db";
import { and, eq, count, desc, type SQL } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const {
      category,
      isActive,
      page = "1",
      limit = "20",
      providerId,
    } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const conditions: SQL[] = [];

    if (category) {
      conditions.push(eq(servicesTable.category, category));
    }

    if (providerId) {
      conditions.push(eq(servicesTable.providerId, providerId));
    }

    if (isActive === "true" || isActive === "false") {
      conditions.push(eq(servicesTable.isActive, isActive === "true"));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, [{ total }]] = await Promise.all([
      db.select({ service: servicesTable, provider: providersTable, profile: profilesTable })
        .from(servicesTable)
        .innerJoin(providersTable, eq(servicesTable.providerId, providersTable.id))
        .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
        .where(whereClause)
        .orderBy(desc(servicesTable.createdAt))
        .limit(limitNum)
        .offset((pageNum - 1) * limitNum),
      db.select({ total: count() }).from(servicesTable).where(whereClause),
    ]);

    const mapped = rows.map(({ service, provider, profile }) => {
      const { passwordHash: _, ...safeProfile } = profile;
      return {
        id: service.id, providerId: service.providerId, title: service.title,
        description: service.description, price: service.price, category: service.category,
        imageUrl: service.imageUrl, isActive: service.isActive, createdAt: service.createdAt,
        provider: {
          id: provider.id, userId: provider.userId, profession: provider.profession,
          verificationStatus: provider.verificationStatus, ratingAvg: provider.ratingAvg,
          profile: safeProfile,
        },
      };
    });

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list services");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/public", async (req, res) => {
  try {
    const { category, page = "1", limit = "20" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const conditions: SQL[] = [eq(servicesTable.isActive, true)];

    if (category) {
      conditions.push(eq(servicesTable.category, category));
    }

    const whereClause = and(...conditions);

    const rows = await db
      .select({ service: servicesTable, provider: providersTable, profile: profilesTable })
      .from(servicesTable)
      .innerJoin(providersTable, eq(servicesTable.providerId, providersTable.id))
      .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
      .where(whereClause)
      .orderBy(desc(servicesTable.createdAt))
      .limit(limitNum)
      .offset((pageNum - 1) * limitNum);
    const [{ total }] = await db.select({ total: count() }).from(servicesTable).where(whereClause);

    const mapped = rows.map(({ service, provider, profile }) => ({
      id: service.id, providerId: service.providerId, title: service.title,
      description: service.description, price: service.price, category: service.category,
      imageUrl: service.imageUrl, isActive: service.isActive, createdAt: service.createdAt,
      providerName: profile.fullName, providerRating: provider.ratingAvg,
    }));

    res.json({ data: mapped, total: Number(total), page: pageNum, limit: limitNum });
  } catch (err) {
    req.log.error({ err }, "Failed to list public services");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:serviceId", async (req, res) => {
  try {
    const { serviceId } = req.params;
    const [row] = await db
      .select({ service: servicesTable, provider: providersTable, profile: profilesTable })
      .from(servicesTable)
      .innerJoin(providersTable, eq(servicesTable.providerId, providersTable.id))
      .innerJoin(profilesTable, eq(providersTable.userId, profilesTable.id))
      .where(eq(servicesTable.id, serviceId))
      .limit(1);

    if (!row) return res.status(404).json({ error: "Service not found" });

    res.json({
      id: row.service.id, providerId: row.service.providerId, title: row.service.title,
      description: row.service.description, price: row.service.price, category: row.service.category,
      imageUrl: row.service.imageUrl, isActive: row.service.isActive, createdAt: row.service.createdAt,
      provider: {
        id: row.provider.id, profession: row.provider.profession,
        ratingAvg: row.provider.ratingAvg, fullName: row.profile.fullName, phone: row.profile.phone,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get service");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { providerId, title, description, price, category } = req.body;
    if (!providerId || !title || !price || !category) return res.status(400).json({ error: "Missing required fields" });
    const [service] = await db.insert(servicesTable).values({ providerId, title, description: description ?? null, price, category, isActive: true }).returning();
    res.status(201).json(service);
  } catch (err) {
    req.log.error({ err }, "Failed to create service");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:serviceId/toggle-active", async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { isActive } = req.body;
    await db.update(servicesTable).set({ isActive }).where(eq(servicesTable.id, serviceId));
    await db.insert(auditLogsTable).values({
      actionType: isActive ? "enable_service" : "disable_service",
      targetTable: "services", targetId: serviceId,
      description: `Service ${isActive ? "enabled" : "disabled"}`,
    });
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle service");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
