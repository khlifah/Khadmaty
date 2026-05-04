import type { Request, Response, NextFunction } from "express";
import { db, sessionsTable, profilesTable } from "../lib/db";
import { eq, gt } from "drizzle-orm";

export interface AuthRequest extends Request {
  user?: typeof profilesTable.$inferSelect;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  const [session] = await db
    .select({ user: profilesTable })
    .from(sessionsTable)
    .innerJoin(profilesTable, eq(sessionsTable.userId, profilesTable.id))
    .where(eq(sessionsTable.token, token))
    .limit(1);

  if (!session) return res.status(401).json({ error: "Invalid or expired token" });
  req.user = session.user;
  next();
}
