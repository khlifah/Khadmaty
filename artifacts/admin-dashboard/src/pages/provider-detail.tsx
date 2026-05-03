import React, { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { api, type ProviderDetail } from "@/lib/api";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Star, ShoppingBag, Package } from "lucide-react";

export default function ProviderDetailPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      api.getProvider(params.id)
        .then(setProvider)
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  return (
    <Layout>
      <div className="p-8">
        <Button variant="ghost" onClick={() => navigate("/providers")} className="mb-6 text-slate-400 hover:text-white -ml-2">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Providers
        </Button>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 bg-slate-800" />
            <Skeleton className="h-48 bg-slate-800" />
          </div>
        ) : !provider ? (
          <p className="text-slate-400">Provider not found.</p>
        ) : (
          <div className="space-y-6">
            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-amber-500/20 rounded-2xl flex items-center justify-center text-2xl font-bold text-amber-400">
                      {provider.profile.fullName.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">{provider.profile.fullName}</h2>
                      <p className="text-slate-400">{provider.profile.email}</p>
                      <p className="text-slate-500 text-sm">{provider.profession}</p>
                    </div>
                  </div>
                  <StatusBadge status={provider.verificationStatus} />
                </div>

                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: "Rating", value: provider.ratingAvg?.toFixed(1) ?? "—", icon: Star },
                    { label: "Total Orders", value: provider.totalOrders, icon: ShoppingBag },
                    { label: "Services", value: provider.services.length, icon: Package },
                    { label: "Experience", value: provider.experienceYears ? `${provider.experienceYears} yrs` : "—", icon: Star },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="bg-slate-800 rounded-lg p-4">
                      <p className="text-xs text-slate-500 mb-1">{label}</p>
                      <p className="text-xl font-bold text-white">{value}</p>
                    </div>
                  ))}
                </div>

                {provider.bio && (
                  <div className="mt-4 p-4 bg-slate-800 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Bio</p>
                    <p className="text-slate-300 text-sm">{provider.bio}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {provider.services.length > 0 && (
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-base">Services ({provider.services.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {provider.services.map(s => (
                      <div key={s.id} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-white">{s.title}</p>
                          <p className="text-xs text-slate-500">{s.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-amber-400">{s.price} SAR</p>
                          <StatusBadge status={s.isActive ? "active" : "inactive"} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
