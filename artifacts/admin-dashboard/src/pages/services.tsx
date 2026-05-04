import React, { useEffect, useState } from "react";
import { Plus, ToggleLeft, ToggleRight } from "lucide-react";
import { api, type Profession } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { formatDate, NO_VALUE } from "@/lib/locale";

export default function ServicesPage() {
  const [professions, setProfessions] = useState<Profession[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const usingFallback = professions.some((profession) => !profession.isManaged);

  async function load() {
    setLoading(true);
    try {
      const data = await api.getProfessions();
      setProfessions(data);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "تعذر تحميل المهن",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit() {
    const normalized = name.trim();
    if (!normalized) {
      toast({
        variant: "destructive",
        title: "اسم المهنة مطلوب",
        description: "أدخل اسم المهنة قبل الحفظ.",
      });
      return;
    }

    setCreating(true);
    try {
      await api.createProfession(normalized);
      setName("");
      toast({
        title: "تمت إضافة المهنة",
        description: "أصبحت المهنة متاحة داخل التطبيق لمزودي الخدمة.",
      });
      await load();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "تعذر إضافة المهنة",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع",
      });
    } finally {
      setCreating(false);
    }
  }

  async function toggleProfession(profession: Profession) {
    setToggling(profession.id);
    try {
      await api.toggleProfession(profession.id, !profession.isActive);
      await load();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "تعذر تحديث المهنة",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع",
      });
    } finally {
      setToggling(null);
    }
  }

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">المهن</h1>
          <p className="mt-1 text-slate-400">
            أضف المهن التي تظهر لمزوّد الخدمة داخل صفحة خدماتي.
          </p>
        </div>

        <Card className="mb-6 border-slate-800 bg-slate-900">
          <CardContent className="p-6">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="مثال: سباك"
                className="bg-slate-800 text-white placeholder:text-slate-500"
              />
              <Button onClick={submit} disabled={creating} className="gap-2 bg-cyan-600 hover:bg-cyan-700">
                <Plus className="h-4 w-4" />
                <span>{creating ? "جارٍ الحفظ..." : "إضافة مهنة"}</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {usingFallback ? (
          <Card className="mb-6 border-amber-500/30 bg-amber-500/10">
            <CardContent className="p-4 text-sm leading-7 text-amber-100">
              يتم عرض المهن الحالية المستخرجة من بيانات المزودين والخدمات لأن جدول المهن لم يُطبّق بعد على Supabase.
              لتفعيل إضافة المهن وإيقافها من لوحة التحكم، نفّذ migration `202605040007_professions.sql`.
            </CardContent>
          </Card>
        ) : null}

        <Card className="border-slate-800 bg-slate-900">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400">المهنة</TableHead>
                    <TableHead className="text-slate-400">الحالة</TableHead>
                    <TableHead className="text-slate-400">تاريخ الإنشاء</TableHead>
                    <TableHead className="text-slate-400">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index} className="border-slate-800">
                        {Array.from({ length: 4 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 bg-slate-800" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : professions.length === 0 ? (
                    <TableRow className="border-slate-800">
                      <TableCell colSpan={4} className="py-12 text-center text-slate-500">
                        لا توجد مهن بعد
                      </TableCell>
                    </TableRow>
                  ) : (
                    professions.map((profession) => (
                      <TableRow key={profession.id} className="border-slate-800 hover:bg-slate-800/50">
                        <TableCell className="font-medium text-white">
                          <div className="flex items-center gap-2">
                            <span>{profession.name}</span>
                            {!profession.isManaged ? (
                              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-200">
                                من البيانات الحالية
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className={profession.isActive ? "text-green-400" : "text-red-400"}>
                          {profession.isActive ? "نشطة" : "موقوفة"}
                        </TableCell>
                        <TableCell className="text-slate-400">
                          {profession.createdAt ? formatDate(profession.createdAt) : NO_VALUE}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={toggling === profession.id || !profession.isManaged}
                              onClick={() => toggleProfession(profession)}
                              className={
                                profession.isActive
                                  ? "gap-1 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                                  : "gap-1 text-green-400 hover:bg-green-500/10 hover:text-green-300"
                              }
                            >
                              {profession.isActive ? (
                                <ToggleRight className="h-4 w-4" />
                              ) : (
                                <ToggleLeft className="h-4 w-4" />
                              )}
                              <span>{profession.isActive ? "إيقاف" : "تفعيل"}</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
