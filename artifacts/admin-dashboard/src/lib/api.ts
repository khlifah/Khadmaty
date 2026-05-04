import { supabase } from "@/lib/supabase";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as JsonRecord;
  }
  return {};
}

function asRecords(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function text(value: unknown): string {
  if (value == null) return "";
  return String(value);
}

function textOrNull(value: unknown): string | null {
  if (value == null) return null;
  const normalized = String(value).trim();
  return normalized === "" ? null : normalized;
}

function numberOrNull(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function booleanValue(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value === "true") return true;
    if (value === "false") return false;
  }
  return fallback;
}

function isMissingRelationError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: string; message?: string };
  const message = (record.message ?? "").toLowerCase();
  return (
    record.code === "PGRST205" ||
    record.code === "42P01" ||
    message.includes("could not find the table") ||
    message.includes("relation") && message.includes("does not exist")
  );
}

function getProfessionsTableReady(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("khadamaty_professions_table_ready_v2") === "1";
}

function setProfessionsTableReady(value: boolean): void {
  if (typeof window === "undefined") return;
  if (value) {
    window.localStorage.setItem("khadamaty_professions_table_ready_v2", "1");
  } else {
    window.localStorage.removeItem("khadamaty_professions_table_ready_v2");
  }
}

function toProfile(row: JsonRecord): Profile {
  return {
    id: text(row.id),
    fullName: text(row.full_name),
    email: text(row.email),
    phone: textOrNull(row.phone),
    role: text(row.role),
    avatarUrl: textOrNull(row.avatar_url),
    isActive: booleanValue(row.is_active, true),
    createdAt: text(row.created_at),
  };
}

function toProvider(row: JsonRecord, profile: Profile): Provider {
  return {
    id: text(row.id),
    userId: text(row.user_id),
    profession: text(row.profession),
    bio: textOrNull(row.bio),
    experienceYears: numberOrNull(row.experience_years),
    verificationStatus: (text(row.verification_status) || "pending") as Provider["verificationStatus"],
    ratingAvg: numberOrNull(row.rating_avg),
    createdAt: text(row.created_at),
    profile,
  };
}

function toCustomer(row: JsonRecord, profile: Profile): Customer {
  return {
    id: text(row.id),
    userId: text(row.user_id),
    address: textOrNull(row.address),
    createdAt: text(row.created_at),
    profile,
  };
}

function toService(row: JsonRecord, provider?: Provider): Service {
  return {
    id: text(row.id),
    providerId: text(row.provider_id),
    title: text(row.title),
    description: textOrNull(row.description),
    price: numberOrNull(row.price) ?? 0,
    category: text(row.category),
    imageUrl: textOrNull(row.image_url),
    isActive: booleanValue(row.is_active, true),
    createdAt: text(row.created_at),
    provider,
  };
}

function toProfession(row: JsonRecord): Profession {
  return {
    id: text(row.id),
    name: text(row.name),
    isActive: booleanValue(row.is_active, true),
    createdAt: text(row.created_at),
    isManaged: true,
  };
}

function toOrder(row: JsonRecord, customer: Profile, provider: Profile, service: Order["service"]): Order {
  return {
    id: text(row.id),
    customerId: text(row.customer_id),
    providerId: text(row.provider_id),
    serviceId: text(row.service_id),
    status: text(row.status),
    requestedDate: textOrNull(row.requested_date),
    address: textOrNull(row.address),
    notes: textOrNull(row.notes),
    totalPrice: numberOrNull(row.total_price),
    createdAt: text(row.created_at),
    customer,
    provider,
    service,
  };
}

function toReport(row: JsonRecord, reporter: Profile, targetUser: Profile): Report {
  return {
    id: text(row.id),
    reporterId: text(row.reporter_id),
    targetUserId: text(row.target_user_id),
    reason: text(row.reason),
    details: textOrNull(row.details),
    status: (text(row.status) || "open") as Report["status"],
    adminId: textOrNull(row.admin_id),
    createdAt: text(row.created_at),
    resolvedAt: textOrNull(row.resolved_at),
    reporter,
    targetUser,
  };
}

function toAuditLog(row: JsonRecord, admin: Profile | null): AuditLog {
  return {
    id: text(row.id),
    adminId: textOrNull(row.admin_id),
    actionType: text(row.action_type),
    targetTable: text(row.target_table),
    targetId: text(row.target_id),
    description: text(row.description),
    createdAt: text(row.created_at),
    admin,
  };
}

async function countRows(
  table: string,
  apply?: (query: any) => any,
): Promise<number> {
  let query = supabase.from(table).select("*", { count: "exact", head: true });
  if (apply) {
    query = apply(query);
  }
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function getProfilesByIds(profileIds: string[]): Promise<Map<string, Profile>> {
  if (profileIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .in("id", profileIds);
  if (error) throw new Error(error.message);
  return new Map(asRecords(data).map((row) => {
    const profile = toProfile(row);
    return [profile.id, profile] as const;
  }));
}

async function getProvidersByIds(providerIds: string[]): Promise<Map<string, JsonRecord>> {
  if (providerIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from("providers")
    .select("*")
    .in("id", providerIds);
  if (error) throw new Error(error.message);
  return new Map(asRecords(data).map((row) => [text(row.id), row] as const));
}

async function getCustomersByIds(customerIds: string[]): Promise<Map<string, JsonRecord>> {
  if (customerIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .in("id", customerIds);
  if (error) throw new Error(error.message);
  return new Map(asRecords(data).map((row) => [text(row.id), row] as const));
}

async function getAdminsByIds(adminIds: string[]): Promise<Map<string, JsonRecord>> {
  if (adminIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from("admins")
    .select("*")
    .in("id", adminIds);
  if (error) throw new Error(error.message);
  return new Map(asRecords(data).map((row) => [text(row.id), row] as const));
}

async function getCurrentAdminContext(): Promise<{ adminId: string; profile: Profile }> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!userData.user) throw new Error("Admin session is missing");

  const userId = userData.user.id;

  const [{ data: profileRow, error: profileError }, { data: adminRow, error: adminError }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("admins").select("*").eq("user_id", userId).maybeSingle(),
  ]);

  if (profileError) throw new Error(profileError.message);
  if (adminError && adminError.code !== "PGRST116") throw new Error(adminError.message);
  if (!profileRow || !adminRow) throw new Error("Access denied: not an admin account");

  const profile = toProfile(asRecord(profileRow));
  if (profile.role !== "admin" || !profile.isActive) {
    throw new Error("Access denied: not an active admin account");
  }

  return {
    adminId: text(asRecord(adminRow).id),
    profile,
  };
}

async function createProviderVerification(input: {
  providerId: string;
  adminId: string;
  status: "approved" | "rejected";
  notes?: string;
}): Promise<void> {
  const { error } = await supabase.from("provider_verifications").insert({
    provider_id: input.providerId,
    admin_id: input.adminId,
    status: input.status,
    notes: input.notes ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function createAuditLog(input: {
  adminId: string;
  actionType: string;
  targetTable: string;
  targetId: string;
  description: string;
}): Promise<void> {
  const { error } = await supabase.from("audit_logs").insert({
    admin_id: input.adminId,
    action_type: input.actionType,
    target_table: input.targetTable,
    target_id: input.targetId,
    description: input.description,
  });
  if (error) throw new Error(error.message);
}

export const api = {
  async getDashboardStats(): Promise<DashboardStats> {
    const [
      totalCustomers,
      totalProviders,
      pendingProviders,
      approvedProviders,
      rejectedProviders,
      totalServices,
      activeServices,
      totalOrders,
      pendingOrders,
      completedOrders,
      openReports,
    ] = await Promise.all([
      countRows("customers"),
      countRows("providers"),
      countRows("providers", (q) => q.eq("verification_status", "pending")),
      countRows("providers", (q) => q.eq("verification_status", "approved")),
      countRows("providers", (q) => q.eq("verification_status", "rejected")),
      countRows("services"),
      countRows("services", (q) => q.eq("is_active", true)),
      countRows("orders"),
      countRows("orders", (q) => q.eq("status", "pending")),
      countRows("orders", (q) => q.eq("status", "completed")),
      countRows("reports", (q) => q.eq("status", "open")),
    ]);

    return {
      totalUsers: totalCustomers + totalProviders,
      totalCustomers,
      totalProviders,
      pendingProviders,
      approvedProviders,
      rejectedProviders,
      totalServices,
      activeServices,
      totalOrders,
      pendingOrders,
      completedOrders,
      openReports,
    };
  },

  async getProviders(params?: Record<string, string>): Promise<Paginated<Provider>> {
    const status = params?.status;
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "20");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;

    let query = supabase
      .from("providers")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status && status !== "all") {
      query = query.eq("verification_status", status);
    }

    const [{ data, error }, total] = await Promise.all([
      query,
      countRows("providers", (q) => status && status !== "all" ? q.eq("verification_status", status) : q),
    ]);

    if (error) throw new Error(error.message);

    const providerRows = asRecords(data);
    const profiles = await getProfilesByIds(providerRows.map((row) => text(row.user_id)));

    return {
      data: providerRows.map((row) => toProvider(row, profiles.get(text(row.user_id))!)),
      total,
      page,
      limit,
    };
  },

  async getProfessions(): Promise<Profession[]> {
    const loadFallback = async (): Promise<Profession[]> => {
      const [{ data: providerData, error: providerError }, { data: serviceData, error: serviceError }] = await Promise.all([
        supabase.from("providers").select("profession, created_at"),
        supabase.from("services").select("category, created_at"),
      ]);

      if (providerError) throw new Error(providerError.message);
      if (serviceError) throw new Error(serviceError.message);

      const map = new Map<string, Profession>();
      for (const row of asRecords(providerData)) {
        const name = text(row.profession).trim();
        if (!name || name.toLowerCase() === "general") continue;
        if (!map.has(name)) {
          map.set(name, {
            id: `fallback:${name}`,
            name,
            isActive: true,
            createdAt: text(row.created_at),
            isManaged: false,
          });
        }
      }
      for (const row of asRecords(serviceData)) {
        const name = text(row.category).trim();
        if (!name) continue;
        if (!map.has(name)) {
          map.set(name, {
            id: `fallback:${name}`,
            name,
            isActive: true,
            createdAt: text(row.created_at),
            isManaged: false,
          });
        }
      }

      return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "ar"));
    };

    if (!getProfessionsTableReady()) {
      return loadFallback();
    }

    try {
      const { data, error } = await supabase
        .from("professions")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      return asRecords(data).map(toProfession);
    } catch (error) {
      if (isMissingRelationError(error)) {
        setProfessionsTableReady(false);
        return loadFallback();
      }
      throw new Error(error instanceof Error ? error.message : String(error));
    }
  },

  async createProfession(name: string): Promise<void> {
    const admin = await getCurrentAdminContext();
    const normalized = name.trim();
    if (!normalized) {
      throw new Error("اسم المهنة مطلوب");
    }

    let data: unknown;
    try {
      const response = await supabase
        .from("professions")
        .insert({
          name: normalized,
          is_active: true,
        })
        .select("id")
        .single();
      if (response.error) throw response.error;
      data = response.data;
      setProfessionsTableReady(true);
    } catch (error) {
      if (isMissingRelationError(error)) {
        setProfessionsTableReady(false);
        throw new Error("جدول المهن غير مطبق بعد على Supabase. نفّذ migration المهن أولًا.");
      }
      throw new Error(error instanceof Error ? error.message : String(error));
    }

    await createAuditLog({
      adminId: admin.adminId,
      actionType: "create_profession",
      targetTable: "professions",
      targetId: text(asRecord(data).id),
      description: `تمت إضافة مهنة جديدة: ${normalized}`,
    });
  },

  async toggleProfession(id: string, isActive: boolean): Promise<void> {
    if (id.startsWith("fallback:")) {
      throw new Error("هذه المهنة معروضة من البيانات الحالية فقط. طبّق migration المهن أولًا لتفعيل الإدارة الكاملة.");
    }

    const admin = await getCurrentAdminContext();
    try {
      const { error } = await supabase
        .from("professions")
        .update({ is_active: isActive })
        .eq("id", id);

      if (error) throw error;
      setProfessionsTableReady(true);
    } catch (error) {
      if (isMissingRelationError(error)) {
        setProfessionsTableReady(false);
        throw new Error("جدول المهن غير مطبق بعد على Supabase. نفّذ migration المهن أولًا.");
      }
      throw new Error(error instanceof Error ? error.message : String(error));
    }

    await createAuditLog({
      adminId: admin.adminId,
      actionType: isActive ? "enable_profession" : "disable_profession",
      targetTable: "professions",
      targetId: id,
      description: isActive ? "تم تفعيل المهنة" : "تم إيقاف المهنة",
    });
  },

  async getProvider(id: string): Promise<ProviderDetail> {
    const [{ data: providerRow, error: providerError }, { data: servicesData, error: servicesError }, totalOrders, totalReviews] = await Promise.all([
      supabase.from("providers").select("*").eq("id", id).single(),
      supabase.from("services").select("*").eq("provider_id", id).order("created_at", { ascending: false }),
      countRows("orders", (q) => q.eq("provider_id", id)),
      countRows("reviews", (q) => q.eq("provider_id", id)),
    ]);

    if (providerError) throw new Error(providerError.message);
    if (servicesError) throw new Error(servicesError.message);

    const providerRecord = asRecord(providerRow);
    const profileMap = await getProfilesByIds([text(providerRecord.user_id)]);
    const profile = profileMap.get(text(providerRecord.user_id));
    if (!profile) throw new Error("Provider profile is missing");

    return {
      ...toProvider(providerRecord, profile),
      services: asRecords(servicesData).map((row) => toService(row)),
      totalOrders,
      totalReviews,
    };
  },

  async approveProvider(id: string, notes?: string): Promise<void> {
    const admin = await getCurrentAdminContext();
    const { error } = await supabase
      .from("providers")
      .update({ verification_status: "approved" })
      .eq("id", id);
    if (error) throw new Error(error.message);

    await Promise.all([
      createProviderVerification({
        providerId: id,
        adminId: admin.adminId,
        status: "approved",
        notes,
      }),
      createAuditLog({
        adminId: admin.adminId,
        actionType: "approve_provider",
        targetTable: "providers",
        targetId: id,
        description: notes ? `تمت الموافقة على مزود الخدمة: ${notes}` : "تمت الموافقة على مزود الخدمة",
      }),
    ]);
  },

  async rejectProvider(id: string, notes?: string): Promise<void> {
    const admin = await getCurrentAdminContext();
    const { error } = await supabase
      .from("providers")
      .update({ verification_status: "rejected" })
      .eq("id", id);
    if (error) throw new Error(error.message);

    await Promise.all([
      createProviderVerification({
        providerId: id,
        adminId: admin.adminId,
        status: "rejected",
        notes,
      }),
      createAuditLog({
        adminId: admin.adminId,
        actionType: "reject_provider",
        targetTable: "providers",
        targetId: id,
        description: notes ? `تم رفض مزود الخدمة: ${notes}` : "تم رفض مزود الخدمة",
      }),
    ]);
  },

  async getCustomers(params?: Record<string, string>): Promise<Paginated<Customer>> {
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "20");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;

    const [{ data, error }, total] = await Promise.all([
      supabase
        .from("customers")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to),
      countRows("customers"),
    ]);

    if (error) throw new Error(error.message);

    const rows = asRecords(data);
    const profiles = await getProfilesByIds(rows.map((row) => text(row.user_id)));

    return {
      data: rows.map((row) => toCustomer(row, profiles.get(text(row.user_id))!)),
      total,
      page,
      limit,
    };
  },

  async toggleUserActive(userId: string, isActive: boolean): Promise<void> {
    const admin = await getCurrentAdminContext();
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", userId);
    if (error) throw new Error(error.message);

    await createAuditLog({
      adminId: admin.adminId,
      actionType: isActive ? "activate_user" : "deactivate_user",
      targetTable: "profiles",
      targetId: userId,
      description: isActive ? "تم تفعيل المستخدم" : "تم تعطيل المستخدم",
    });
  },

  async getServices(params?: Record<string, string>): Promise<Paginated<Service>> {
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "20");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;
    const category = params?.category;
    const rawIsActive = params?.isActive;

    let query = supabase
      .from("services")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (category) {
      query = query.eq("category", category);
    }

    if (rawIsActive === "true" || rawIsActive === "false") {
      query = query.eq("is_active", rawIsActive === "true");
    }

    const [{ data, error }, total] = await Promise.all([
      query,
      countRows("services", (q) => {
        let scoped = q;
        if (category) scoped = scoped.eq("category", category);
        if (rawIsActive === "true" || rawIsActive === "false") {
          scoped = scoped.eq("is_active", rawIsActive === "true");
        }
        return scoped;
      }),
    ]);

    if (error) throw new Error(error.message);

    const rows = asRecords(data);
    const providerMap = await getProvidersByIds(rows.map((row) => text(row.provider_id)));
    const profileMap = await getProfilesByIds(
      [...providerMap.values()].map((row) => text(row.user_id)),
    );

    return {
      data: rows.map((row) => {
        const providerRow = providerMap.get(text(row.provider_id));
        const provider = providerRow
          ? toProvider(providerRow, profileMap.get(text(providerRow.user_id))!)
          : undefined;
        return toService(row, provider);
      }),
      total,
      page,
      limit,
    };
  },

  async toggleService(id: string, isActive: boolean): Promise<void> {
    const admin = await getCurrentAdminContext();
    const { error } = await supabase
      .from("services")
      .update({ is_active: isActive })
      .eq("id", id);
    if (error) throw new Error(error.message);

    await createAuditLog({
      adminId: admin.adminId,
      actionType: isActive ? "enable_service" : "disable_service",
      targetTable: "services",
      targetId: id,
      description: isActive ? "تم تفعيل الخدمة" : "تم إيقاف الخدمة",
    });
  },

  async getOrders(params?: Record<string, string>): Promise<Paginated<Order>> {
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "20");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;
    const status = params?.status;

    let query = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const [{ data, error }, total] = await Promise.all([
      query,
      countRows("orders", (q) => status && status !== "all" ? q.eq("status", status) : q),
    ]);

    if (error) throw new Error(error.message);

    const rows = asRecords(data);
    const [customerMap, providerMap, serviceMap] = await Promise.all([
      getCustomersByIds(rows.map((row) => text(row.customer_id))),
      getProvidersByIds(rows.map((row) => text(row.provider_id))),
      (async () => {
        const serviceIds = rows.map((row) => text(row.service_id));
        if (serviceIds.length === 0) return new Map<string, JsonRecord>();
        const { data: servicesData, error: servicesError } = await supabase
          .from("services")
          .select("id, title, category")
          .in("id", serviceIds);
        if (servicesError) throw new Error(servicesError.message);
        return new Map(asRecords(servicesData).map((row) => [text(row.id), row] as const));
      })(),
    ]);

    const profileIds = [
      ...new Set([
        ...[...customerMap.values()].map((row) => text(row.user_id)),
        ...[...providerMap.values()].map((row) => text(row.user_id)),
      ]),
    ];
    const profiles = await getProfilesByIds(profileIds);

    return {
      data: rows.map((row) => {
        const customerRow = customerMap.get(text(row.customer_id));
        const providerRow = providerMap.get(text(row.provider_id));
        const serviceRow = serviceMap.get(text(row.service_id));
        const customer = profiles.get(text(customerRow?.user_id));
        const provider = profiles.get(text(providerRow?.user_id));

        if (!customer || !provider || !serviceRow) {
          throw new Error("Order relation data is incomplete");
        }

        return toOrder(row, customer, provider, {
          id: text(serviceRow.id),
          title: text(serviceRow.title),
          category: text(serviceRow.category),
        });
      }),
      total,
      page,
      limit,
    };
  },

  async getReports(params?: Record<string, string>): Promise<Paginated<Report>> {
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "20");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;
    const status = params?.status;

    let query = supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const [{ data, error }, total] = await Promise.all([
      query,
      countRows("reports", (q) => status && status !== "all" ? q.eq("status", status) : q),
    ]);

    if (error) throw new Error(error.message);

    const rows = asRecords(data);
    const profileIds = [
      ...new Set(rows.flatMap((row) => [text(row.reporter_id), text(row.target_user_id)])),
    ];
    const profiles = await getProfilesByIds(profileIds);

    return {
      data: rows.map((row) => {
        const reporter = profiles.get(text(row.reporter_id));
        const target = profiles.get(text(row.target_user_id));
        if (!reporter || !target) {
          throw new Error("Report relation data is incomplete");
        }
        return toReport(row, reporter, target);
      }),
      total,
      page,
      limit,
    };
  },

  async resolveReport(id: string): Promise<void> {
    const admin = await getCurrentAdminContext();
    const { error } = await supabase
      .from("reports")
      .update({
        status: "resolved",
        resolved_at: new Date().toISOString(),
        admin_id: admin.adminId,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);

    await createAuditLog({
      adminId: admin.adminId,
      actionType: "resolve_report",
      targetTable: "reports",
      targetId: id,
      description: "تمت معالجة البلاغ بواسطة الأدمن",
    });
  },

  async getAuditLogs(params?: Record<string, string>): Promise<Paginated<AuditLog>> {
    const page = Number(params?.page ?? "1");
    const limit = Number(params?.limit ?? "50");
    const from = Math.max(0, (page - 1) * limit);
    const to = from + limit - 1;

    const [{ data, error }, total] = await Promise.all([
      supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to),
      countRows("audit_logs"),
    ]);

    if (error) throw new Error(error.message);

    const rows = asRecords(data);
    const admins = await getAdminsByIds(rows.map((row) => text(row.admin_id)).filter(Boolean));
    const profiles = await getProfilesByIds(
      [...admins.values()].map((row) => text(row.user_id)),
    );

    return {
      data: rows.map((row) => {
        const adminRow = admins.get(text(row.admin_id));
        const admin = adminRow ? profiles.get(text(adminRow.user_id)) ?? null : null;
        return toAuditLog(row, admin);
      }),
      total,
      page,
      limit,
    };
  },
};

export interface DashboardStats {
  totalUsers: number;
  totalCustomers: number;
  totalProviders: number;
  pendingProviders: number;
  approvedProviders: number;
  rejectedProviders: number;
  totalServices: number;
  activeServices: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  openReports: number;
}

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Provider {
  id: string;
  userId: string;
  profession: string;
  bio: string | null;
  experienceYears: number | null;
  verificationStatus: "pending" | "approved" | "rejected";
  ratingAvg: number | null;
  createdAt: string;
  profile: Profile;
}

export interface ProviderDetail extends Provider {
  services: Service[];
  totalOrders: number;
  totalReviews: number;
}

export interface Customer {
  id: string;
  userId: string;
  address: string | null;
  createdAt: string;
  profile: Profile;
}

export interface Service {
  id: string;
  providerId: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  provider?: Provider;
}

export interface Profession {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  isManaged: boolean;
}

export interface Order {
  id: string;
  customerId: string;
  providerId: string;
  serviceId: string;
  status: string;
  requestedDate: string | null;
  address: string | null;
  notes: string | null;
  totalPrice: number | null;
  createdAt: string;
  customer: Profile;
  provider: Profile;
  service: { id: string; title: string; category: string };
}

export interface Report {
  id: string;
  reporterId: string;
  targetUserId: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved";
  adminId: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: Profile;
  targetUser: Profile;
}

export interface AuditLog {
  id: string;
  adminId: string | null;
  actionType: string;
  targetTable: string;
  targetId: string;
  description: string;
  createdAt: string;
  admin: Profile | null;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
