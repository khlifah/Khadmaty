import React, { useEffect, useState } from "react";
import { api, type Report } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, ChevronLeft, ChevronRight } from "lucide-react";

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("open");
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<string | null>(null);
  const limit = 20;

  async function load() {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), limit: String(limit) };
    if (status !== "all") params.status = status;
    const res = await api.getReports(params).catch(() => null);
    if (res) { setReports(res.data); setTotal(res.total); }
    setLoading(false);
  }

  useEffect(() => { load(); }, [page, status]);

  async function resolve(id: string) {
    setResolving(id);
    await api.resolveReport(id).catch(() => null);
    setResolving(null);
    load();
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-slate-400 mt-1">{total} reports</p>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-0">
            <div className="p-4 border-b border-slate-800">
              <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
                <SelectTrigger className="w-36 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">Reporter</TableHead>
                    <TableHead className="text-slate-400">Target</TableHead>
                    <TableHead className="text-slate-400">Reason</TableHead>
                    <TableHead className="text-slate-400">Status</TableHead>
                    <TableHead className="text-slate-400">Date</TableHead>
                    <TableHead className="text-slate-400 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={i} className="border-slate-800">
                        {Array.from({ length: 6 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-4 bg-slate-800" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : reports.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={6} className="text-center text-slate-500 py-12">No reports found</TableCell>
                    </TableRow>
                  ) : reports.map(r => (
                    <TableRow key={r.id} className="border-slate-800 hover:bg-slate-800/50">
                      <TableCell className="font-medium text-white">{r.reporter.fullName}</TableCell>
                      <TableCell className="text-slate-400">{r.targetUser.fullName}</TableCell>
                      <TableCell className="text-slate-300 max-w-xs truncate">{r.reason}</TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                      <TableCell className="text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          {r.status === "open" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={resolving === r.id}
                              onClick={() => resolve(r.id)}
                              className="text-green-400 hover:text-green-300 hover:bg-green-500/10"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              {resolving === r.id ? "Resolving..." : "Resolve"}
                            </Button>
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
                <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="text-slate-400"><ChevronLeft className="w-4 h-4" /></Button>
                  <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="text-slate-400"><ChevronRight className="w-4 h-4" /></Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
