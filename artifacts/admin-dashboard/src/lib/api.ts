const BASE = "/api";

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

export const api = {
  getDashboardStats: () => req<DashboardStats>("/dashboard/stats"),
  getProviders: (params?: Record<string, string>) =>
    req<Paginated<Provider>>(`/providers?${new URLSearchParams(params)}`),
  getProvider: (id: string) => req<ProviderDetail>(`/providers/${id}`),
  approveProvider: (id: string, notes?: string) =>
    req(`/providers/${id}/approve`, { method: "POST", body: JSON.stringify({ notes }) }),
  rejectProvider: (id: string, notes?: string) =>
    req(`/providers/${id}/reject`, { method: "POST", body: JSON.stringify({ notes }) }),
  getCustomers: (params?: Record<string, string>) =>
    req<Paginated<Customer>>(`/customers?${new URLSearchParams(params)}`),
  toggleUserActive: (userId: string, isActive: boolean) =>
    req(`/users/${userId}/toggle-active`, { method: "POST", body: JSON.stringify({ isActive }) }),
  getServices: (params?: Record<string, string>) =>
    req<Paginated<Service>>(`/services?${new URLSearchParams(params)}`),
  toggleService: (id: string, isActive: boolean) =>
    req(`/services/${id}/toggle-active`, { method: "POST", body: JSON.stringify({ isActive }) }),
  getOrders: (params?: Record<string, string>) =>
    req<Paginated<Order>>(`/orders?${new URLSearchParams(params)}`),
  getReports: (params?: Record<string, string>) =>
    req<Paginated<Report>>(`/reports?${new URLSearchParams(params)}`),
  resolveReport: (id: string) =>
    req(`/reports/${id}/resolve`, { method: "POST" }),
  getAuditLogs: (params?: Record<string, string>) =>
    req<Paginated<AuditLog>>(`/audit-logs?${new URLSearchParams(params)}`),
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
