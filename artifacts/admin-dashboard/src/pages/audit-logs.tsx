import React, { useEffect, useState } from "react";
import { api, type AuditLog } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";

const actionColors: Record<string, string> = {
  approve_provider: "bg-green-500/15 text-green-400 border-green-500/30",
  reject_provider: "bg-red-500/15 text-red-400 border-red-500/30",
  activate_user: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  deactivate_user: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  enable_service: "bg-green-500/15 text-green-400 border-green-500/30",
  disable_service: "bg-red-500/15 text-red-400 border-red-500/30",
  resolve_report: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 50;

  async function load() {
    setLoading(true);
    const res = await api.getAuditLogs({ page: String(page), limit: String(limit) }).catch(() => null);
    if (res) { setLogs(res.data); setTotal(res.total); }
    setLoading(false);
  }

  useEffect(() => { load(); }, [page]);

  const totalPages = Math.ceil(total / limit);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
          <p className="text-slate-400 mt-1">Track all administrative actions</p>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">Action</TableHead>
                    <TableHead className="text-slate-400">Description</TableHead>
                    <TableHead className="text-slate-400">Target</TableHead>
                    <TableHead className="text-slate-400">Admin</TableHead>
                    <TableHead className="text-slate-400">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <TableRow key={i} className="border-slate-800">
                        {Array.from({ length: 5 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-4 bg-slate-800" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : logs.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={5} className="text-center text-slate-500 py-12">No audit logs yet</TableCell>
                    </TableRow>
                  ) : logs.map(log => (
                    <TableRow key={log.id} className="border-slate-800 hover:bg-slate-800/50">
                      <TableCell>
                        <Badge className={`border text-xs ${actionColors[log.actionType] ?? "bg-slate-500/15 text-slate-400 border-slate-500/30"}`}>
                          {log.actionType.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-300 max-w-xs truncate">{log.description}</TableCell>
                      <TableCell className="text-slate-400 font-mono text-xs">{log.targetTable}/{log.targetId.slice(0, 8)}…</TableCell>
                      <TableCell className="text-slate-400">{log.admin?.fullName ?? "System"}</TableCell>
                      <TableCell className="text-slate-400 text-sm">{new Date(log.createdAt).toLocaleString()}</TableCell>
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
