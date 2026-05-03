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
    if (res) { setProviders(res.data); setTotal(res.total); }
    setLoading(false);
  }

  useEffect(() => { load(); }, [page, status]);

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
    load();
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Providers</h1>
          <p className="text-slate-400 mt-1">{total} total providers</p>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-0">
            <div className="flex gap-3 p-4 border-b border-slate-800">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="Search providers..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
              <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
                <SelectTrigger className="w-36 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">Name</TableHead>
                    <TableHead className="text-slate-400">Email</TableHead>
                    <TableHead className="text-slate-400">Profession</TableHead>
                    <TableHead className="text-slate-400">Status</TableHead>
                    <TableHead className="text-slate-400">Rating</TableHead>
                    <TableHead className="text-slate-400">Joined</TableHead>
                    <TableHead className="text-slate-400 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={i} className="border-slate-800">
                        {Array.from({ length: 7 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-4 bg-slate-800" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : filtered.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={7} className="text-center text-slate-500 py-12">No providers found</TableCell>
                    </TableRow>
                  ) : filtered.map(p => (
                    <TableRow key={p.id} className="border-slate-800 hover:bg-slate-800/50">
                      <TableCell className="font-medium text-white">{p.profile.fullName}</TableCell>
                      <TableCell className="text-slate-400">{p.profile.email}</TableCell>
                      <TableCell className="text-slate-300">{p.profession}</TableCell>
                      <TableCell><StatusBadge status={p.verificationStatus} /></TableCell>
                      <TableCell className="text-slate-300">{p.ratingAvg?.toFixed(1) ?? "—"}</TableCell>
                      <TableCell className="text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</TableCell>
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
                <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="text-slate-400">
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="text-slate-400">
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!actionProvider} onOpenChange={o => { if (!o) { setActionProvider(null); setNotes(""); } }}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">
              {actionProvider?.action === "approve" ? "Approve Provider" : "Reject Provider"}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {actionProvider?.action === "approve"
                ? "This provider will be able to list services and receive orders."
                : "The provider will be notified of this decision."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label className="text-slate-300">Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add a note..."
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setActionProvider(null); setNotes(""); }} className="text-slate-400">Cancel</Button>
            <Button
              onClick={confirmAction}
              disabled={acting}
              className={actionProvider?.action === "approve" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {acting ? "Processing..." : actionProvider?.action === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
