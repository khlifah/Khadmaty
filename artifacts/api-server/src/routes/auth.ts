import { Router } from "express";
import { db, profilesTable, customersTable, providersTable, sessionsTable } from "../lib/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

const router = Router();

async function getCustomerProfile(userId: string) {
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.userId, userId))
    .limit(1);

  return customer ?? null;
}

async function getProviderProfile(userId: string) {
  const [provider] = await db
    .select()
    .from(providersTable)
    .where(eq(providersTable.userId, userId))
    .limit(1);

  return provider ?? null;
}

router.post("/auth/register", async (req, res) => {
  try {
    const { email, password, fullName, phone, role, profession } = req.body;
    if (!email || !password || !fullName || !role) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const existing = await db.select().from(profilesTable).where(eq(profilesTable.email, email)).limit(1);
    if (existing.length > 0) return res.status(409).json({ error: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);
    const [profile] = await db.insert(profilesTable).values({
      email, fullName, phone: phone ?? null, role, passwordHash,
    }).returning();

    let customerProfile = null;
    let providerProfile = null;

    if (role === "customer") {
      const [customer] = await db
        .insert(customersTable)
        .values({ userId: profile.id })
        .returning();
      customerProfile = customer;
    } else if (role === "provider") {
      const [provider] = await db.insert(providersTable).values({
        userId: profile.id,
        profession: profession ?? "General",
        verificationStatus: "pending",
      }).returning();
      providerProfile = provider;
    }

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(sessionsTable).values({ userId: profile.id, token, expiresAt });

    const { passwordHash: _, ...safeProfile } = profile;
    res.status(201).json({ token, profile: safeProfile, customerProfile, providerProfile });
  } catch (err) {
    req.log.error({ err }, "Register failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });

    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.email, email)).limit(1);
    if (!profile) return res.status(401).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, profile.passwordHash);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    if (!profile.isActive) return res.status(403).json({ error: "Account is deactivated" });

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(sessionsTable).values({ userId: profile.id, token, expiresAt });

    const customerProfile = profile.role === "customer"
      ? await getCustomerProfile(profile.id)
      : null;
    const providerProfile = profile.role === "provider"
      ? await getProviderProfile(profile.id)
      : null;

    const { passwordHash: _, ...safeProfile } = profile;
    res.json({ token, profile: safeProfile, customerProfile, providerProfile });
  } catch (err) {
    req.log.error({ err }, "Login failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    await db.delete(sessionsTable).where(eq(sessionsTable.token, token)).catch(() => null);
  }
  res.json({ success: true });
});

router.get("/auth/me", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const [session] = await db
    .select({ user: profilesTable })
    .from(sessionsTable)
    .innerJoin(profilesTable, eq(sessionsTable.userId, profilesTable.id))
    .where(eq(sessionsTable.token, token))
    .limit(1);

  if (!session) return res.status(401).json({ error: "Invalid token" });

  const { passwordHash: _, ...safeProfile } = session.user;
  const customerProfile = session.user.role === "customer"
    ? await getCustomerProfile(session.user.id)
    : null;
  const providerProfile = session.user.role === "provider"
    ? await getProviderProfile(session.user.id)
    : null;

  res.json({ profile: safeProfile, customerProfile, providerProfile });
});

export default router;
