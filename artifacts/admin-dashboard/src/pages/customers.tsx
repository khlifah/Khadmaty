import React, { useEffect, useState } from "react";
import { api, type Customer } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, ToggleLeft, ToggleRight, ChevronLeft, ChevronRight } from "lucide-react";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const limit = 20;

  async function load() {
    setLoading(true);
    const res = await api.getCustomers({ page: String(page), limit: String(limit) }).catch(() => null);
    if (res) { setCustomers(res.data); setTotal(res.total); }
    setLoading(false);
  }

  useEffect(() => { load(); }, [page]);

  const filtered = search
    ? customers.filter(c =>
        c.profile.fullName.toLowerCase().includes(search.toLowerCase()) ||
        c.profile.email.toLowerCase().includes(search.toLowerCase())
      )
    : customers;

  async function toggleActive(customer: Customer) {
    setToggling(customer.userId);
    await api.toggleUserActive(customer.userId, !customer.profile.isActive).catch(() => null);
    setToggling(null);
    load();
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Customers</h1>
          <p className="text-slate-400 mt-1">{total} registered customers</p>
        </div>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-0">
            <div className="p-4 border-b border-slate-800">
              <div className="relative max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="Search customers..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">Name</TableHead>
                    <TableHead className="text-slate-400">Email</TableHead>
                    <TableHead className="text-slate-400">Phone</TableHead>
                    <TableHead className="text-slate-400">Status</TableHead>
                    <TableHead className="text-slate-400">Joined</TableHead>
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
                  ) : filtered.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={6} className="text-center text-slate-500 py-12">No customers found</TableCell>
                    </TableRow>
                  ) : filtered.map(c => (
                    <TableRow key={c.id} className="border-slate-800 hover:bg-slate-800/50">
                      <TableCell className="font-medium text-white">{c.profile.fullName}</TableCell>
                      <TableCell className="text-slate-400">{c.profile.email}</TableCell>
                      <TableCell className="text-slate-400">{c.profile.phone ?? "—"}</TableCell>
                      <TableCell>
                        <Badge className={c.profile.isActive ? "bg-green-500/15 text-green-400 border-green-500/30" : "bg-slate-500/15 text-slate-400 border-slate-500/30"}>
                          {c.profile.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={toggling === c.userId}
                            onClick={() => toggleActive(c)}
                            className={c.profile.isActive ? "text-red-400 hover:text-red-300 hover:bg-red-500/10" : "text-green-400 hover:text-green-300 hover:bg-green-500/10"}
                          >
                            {c.profile.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            <span className="ml-1">{c.profile.isActive ? "Deactivate" : "Activate"}</span>
                          </Button>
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
    </Layout>
  );
}
