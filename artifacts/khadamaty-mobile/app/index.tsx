import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { LoadingScreen } from "@/components/LoadingScreen";

export default function SplashIndex() {
  const { user, profile, providerProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user || !profile) {
      router.replace("/role-select");
      return;
    }

    if (profile.role === "customer") {
      router.replace("/(customer)/home");
    } else if (profile.role === "provider") {
      const status = providerProfile?.verification_status ?? "pending";
      if (status === "approved") {
        router.replace("/(provider)/dashboard");
      } else if (status === "rejected") {
        router.replace("/rejected");
      } else {
        router.replace("/pending-approval");
      }
    }
  }, [loading, user, profile, providerProfile]);

  return <LoadingScreen />;
}
