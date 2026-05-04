import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api, type Provider } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { CheckCircle, XCircle, Eye, Search, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatDate, getPaginationLabel, NO_VALUE } from "@/lib/locale";

export default function ProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionProvider, setActionProvider] = useState<{ id: string; action: "approve" | "reject" } | null>(null);
  const [notes, setNotes] = useState("");
  const [acting, setActing] = useState(false);
  const [, navigate] = useLocation();

  const limit = 20;

  async function load() {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), limit: String(limit) };
    if (status !== "all") params.status = status;
    const res = await api.getProviders(params).catch(() => null);
    if (res) {
      setProviders(res.data);
      setTotal(res.total);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, [page, status]);

  const filtered = search
    ? providers.filter(p =>
        p.profile.fullName.toLowerCase().includes(search.toLowerCase()) ||
        p.profile.email.toLowerCase().includes(search.toLowerCase()) ||
        p.profession.toLowerCase().includes(search.toLowerCase())
      )
    : providers;

  async function confirmAction() {
    if (!actionProvider) return;
    setActing(true);
    if (actionProvider.action === "approve") {
      await api.approveProvider(actionProvider.id, notes).catch(() => null);
    } else {
      await api.rejectProvider(actionProvider.id, notes).catch(() => null);
    }
    setActing(false);
    setActionProvider(null);
    setNotes("");
    void load();
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">مزودو الخدمة</h1>
          <p className="text-slate-400 mt-1">إجمالي مزودي الخدمة: {total}</p>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-0">
            <div className="flex gap-3 p-4 border-b border-slate-800">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="ابحث عن مزود خدمة..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pr-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
              <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
                <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="pending">قيد المراجعة</SelectItem>
                  <SelectItem value="approved">مقبول</SelectItem>
                  <SelectItem value="rejected">مرفوض</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">الاسم</TableHead>
                    <TableHead className="text-slate-400">البريد الإلكتروني</TableHead>
                    <TableHead className="text-slate-400">المهنة</TableHead>
                    <TableHead className="text-slate-400">الحالة</TableHead>
                    <TableHead className="text-slate-400">التقييم</TableHead>
                    <TableHead className="text-slate-400">تاريخ الانضمام</TableHead>
                    <TableHead className="text-slate-400">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={i} className="border-slate-800">
                        {Array.from({ length: 7 }).map((__, j) => (
                          <TableCell key={j}><Skeleton className="h-4 bg-slate-800" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : filtered.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={7} className="text-center text-slate-500 py-12">لا يوجد مزودو خدمة</TableCell>
                    </TableRow>
                  ) : filtered.map(p => (
                    <TableRow key={p.id} className="border-slate-800 hover:bg-slate-800/50">
                      <TableCell className="font-medium text-white">{p.profile.fullName}</TableCell>
                      <TableCell className="text-slate-400">{p.profile.email}</TableCell>
                      <TableCell className="text-slate-300">{p.profession}</TableCell>
                      <TableCell><StatusBadge status={p.verificationStatus} /></TableCell>
                      <TableCell className="text-slate-300">{p.ratingAvg?.toFixed(1) ?? NO_VALUE}</TableCell>
                      <TableCell className="text-slate-400">{formatDate(p.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-slate-400 hover:text-white" onClick={() => navigate(`/providers/${p.id}`)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          {p.verificationStatus === "pending" && (
                            <>
                              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-green-400 hover:text-green-300 hover:bg-green-500/10" onClick={() => setActionProvider({ id: p.id, action: "approve" })}>
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={() => setActionProvider({ id: p.id, action: "reject" })}>
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-slate-800">
                <p className="text-sm text-slate-500">{getPaginationLabel(page, totalPages)}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="text-slate-400">
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="text-slate-400">
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!actionProvider} onOpenChange={open => { if (!open) { setActionProvider(null); setNotes(""); } }}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">
              {actionProvider?.action === "approve" ? "الموافقة على مزود الخدمة" : "رفض مزود الخدمة"}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {actionProvider?.action === "approve"
                ? "سيتمكن مزود الخدمة من عرض خدماته واستقبال الطلبات."
                : "سيتم إشعار مزود الخدمة بهذا القرار."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="text-slate-300">ملاحظات (اختياري)</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="أضف ملاحظة..."
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setActionProvider(null); setNotes(""); }} className="text-slate-400">إلغاء</Button>
            <Button
              onClick={confirmAction}
              disabled={acting}
              className={actionProvider?.action === "approve" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {acting ? "جارٍ التنفيذ..." : actionProvider?.action === "approve" ? "موافقة" : "رفض"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
