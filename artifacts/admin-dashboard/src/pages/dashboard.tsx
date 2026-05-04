import React, { useEffect, useState } from "react";
import { api, type DashboardStats } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users, UserCheck, Clock, CheckCircle, XCircle,
  Wrench, ClipboardList, Flag,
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
          <h1 className="text-2xl font-bold text-white">لوحة المعلومات</h1>
          <p className="text-slate-400 mt-1">نظرة عامة على المنصة والمؤشرات الأساسية</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            تعذر تحميل الإحصاءات: {error}
          </div>
        )}

        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-medium text-slate-500 tracking-wider mb-4">المستخدمون</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="إجمالي المستخدمين" value={stats?.totalUsers ?? 0} icon={Users} color="amber" />
                  <StatCard label="العملاء" value={stats?.totalCustomers ?? 0} icon={Users} color="blue" />
                  <StatCard label="مزودو الخدمة" value={stats?.totalProviders ?? 0} icon={UserCheck} color="purple" />
                </>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-slate-500 tracking-wider mb-4">اعتماد مزودي الخدمة</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="بانتظار المراجعة" value={stats?.pendingProviders ?? 0} icon={Clock} color="amber" />
                  <StatCard label="الموافق عليهم" value={stats?.approvedProviders ?? 0} icon={CheckCircle} color="green" />
                  <StatCard label="المرفوضون" value={stats?.rejectedProviders ?? 0} icon={XCircle} color="red" />
                </>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-slate-500 tracking-wider mb-4">النشاط</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 bg-slate-800" />)
              ) : (
                <>
                  <StatCard label="إجمالي الخدمات" value={stats?.totalServices ?? 0} icon={Wrench} color="blue" />
                  <StatCard label="الخدمات النشطة" value={stats?.activeServices ?? 0} icon={CheckCircle} color="green" />
                  <StatCard label="إجمالي الطلبات" value={stats?.totalOrders ?? 0} icon={ClipboardList} color="purple" />
                  <StatCard label="البلاغات المفتوحة" value={stats?.openReports ?? 0} icon={Flag} color="red" />
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
