import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import ProvidersPage from "@/pages/providers";
import ProviderDetailPage from "@/pages/provider-detail";
import CustomersPage from "@/pages/customers";
import ServicesPage from "@/pages/services";
import OrdersPage from "@/pages/orders";
import ReportsPage from "@/pages/reports";
import AuditLogsPage from "@/pages/audit-logs";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function AppRoutes() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return <LoginPage />;
  }

  return (
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/providers" component={ProvidersPage} />
      <Route path="/providers/:id" component={ProviderDetailPage} />
      <Route path="/customers" component={CustomersPage} />
      <Route path="/services" component={ServicesPage} />
      <Route path="/orders" component={OrdersPage} />
      <Route path="/reports" component={ReportsPage} />
      <Route path="/audit-logs" component={AuditLogsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppRoutes />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
