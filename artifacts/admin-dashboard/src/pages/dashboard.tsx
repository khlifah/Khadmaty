import React, { useEffect, useState } from "react";
import { api, type DashboardStats } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users, UserCheck, Clock, CheckCircle, XCircle,
  Wrench, ClipboardList, Flag, TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getDashboardStats()
      .then(setStats)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Platform overview and key metrics</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            Failed to load stats: {error}
          </div>
        )}

        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-4">Users</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="Total Users" value={stats?.totalUsers ?? 0} icon={Users} color="amber" />
                  <StatCard label="Customers" value={stats?.totalCustomers ?? 0} icon={Users} color="blue" />
                  <StatCard label="Providers" value={stats?.totalProviders ?? 0} icon={UserCheck} color="purple" />
                </>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-4">Provider Verification</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="Pending Review" value={stats?.pendingProviders ?? 0} icon={Clock} color="amber" />
                  <StatCard label="Approved" value={stats?.approvedProviders ?? 0} icon={CheckCircle} color="green" />
                  <StatCard label="Rejected" value={stats?.rejectedProviders ?? 0} icon={XCircle} color="red" />
                </>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-4">Activity</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="Total Services" value={stats?.totalServices ?? 0} icon={Wrench} color="blue" />
                  <StatCard label="Active Services" value={stats?.activeServices ?? 0} icon={TrendingUp} color="green" />
                  <StatCard label="Total Orders" value={stats?.totalOrders ?? 0} icon={ClipboardList} color="purple" />
                  <StatCard label="Open Reports" value={stats?.openReports ?? 0} icon={Flag} color="red" />
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
