import {
  pgTable, uuid, text, timestamp, boolean, integer, numeric, pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const roleEnum = pgEnum("role", ["admin", "customer", "provider"]);
export const verificationEnum = pgEnum("verification_status", ["pending", "approved", "rejected"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "accepted", "completed", "cancelled"]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved"]);

export const profilesTable = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  role: roleEnum("role").notNull().default("customer"),
  avatarUrl: text("avatar_url"),
  isActive: boolean("is_active").notNull().default(true),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const customersTable = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profilesTable.id),
  address: text("address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const providersTable = pgTable("providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profilesTable.id),
  profession: text("profession").notNull(),
  bio: text("bio"),
  experienceYears: integer("experience_years"),
  verificationStatus: verificationEnum("verification_status").notNull().default("pending"),
  ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const servicesTable = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  providerId: uuid("provider_id").notNull().references(() => providersTable.id),
  title: text("title").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const ordersTable = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  providerId: uuid("provider_id").notNull().references(() => providersTable.id),
  serviceId: uuid("service_id").notNull().references(() => servicesTable.id),
  status: orderStatusEnum("status").notNull().default("pending"),
  requestedDate: timestamp("requested_date"),
  address: text("address"),
  notes: text("notes"),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reviewsTable = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => ordersTable.id),
  providerId: uuid("provider_id").notNull().references(() => providersTable.id),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reportsTable = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: uuid("reporter_id").notNull().references(() => profilesTable.id),
  targetUserId: uuid("target_user_id").notNull().references(() => profilesTable.id),
  reason: text("reason").notNull(),
  details: text("details"),
  status: reportStatusEnum("status").notNull().default("open"),
  adminId: uuid("admin_id").references(() => profilesTable.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogsTable = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").references(() => profilesTable.id),
  actionType: text("action_type").notNull(),
  targetTable: text("target_table").notNull(),
  targetId: text("target_id").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profilesTable.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Profile = typeof profilesTable.$inferSelect;
export type Provider = typeof providersTable.$inferSelect;
export type Customer = typeof customersTable.$inferSelect;
export type Service = typeof servicesTable.$inferSelect;
export type Order = typeof ordersTable.$inferSelect;
export type Report = typeof reportsTable.$inferSelect;
export type AuditLog = typeof auditLogsTable.$inferSelect;

export const insertProfileSchema = createInsertSchema(profilesTable).omit({ id: true, createdAt: true });
export const insertProviderSchema = createInsertSchema(providersTable).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customersTable).omit({ id: true, createdAt: true });
export const insertServiceSchema = createInsertSchema(servicesTable).omit({ id: true, createdAt: true });
export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true });
