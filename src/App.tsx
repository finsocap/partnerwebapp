import { useEffect } from "react";
import { metadata } from "./metadata";
import { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { isRouteAllowedForStatus, normalizePartnerStatus } from "./utils/partnerStatus";
import AppShell from "./components/AppShell";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardHomePage from "./pages/DashboardHomePage";
import ServicesCatalogPage from "./pages/ServicesCatalogPage";
import ServiceApplyWizardPage from "./pages/ServiceApplyWizardPage";
import CustomersPage from "./pages/CustomersPage";
import CustomerDetailPage from "./pages/CustomerDetailPage";
import DraftsPage from "./pages/DraftsPage";
import ServiceRequestsPage from "./pages/ServiceRequestsPage";
import RequestDetailPage from "./pages/RequestDetailPage";
import PaymentPage from "./pages/PaymentPage";
import EarningsPage from "./pages/EarningsPage";
import PayoutsPage from "./pages/PayoutsPage";
import NotificationsPage from "./pages/NotificationsPage";
import SupportPage from "./pages/SupportPage";
import ProfilePage from "./pages/ProfilePage";
import PartnerStatusPage from "./pages/PartnerStatusPage";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, partner, profileLoading } = useAuth();
  const location = useLocation();

  if (!token) return <Navigate to="/login" replace />;

  if (profileLoading && !partner) {
    return (
      <div className="min-h-screen bg-[#f4f7fe] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    );
  }

  const status = normalizePartnerStatus(partner);
  if (!isRouteAllowedForStatus(location.pathname, status)) {
    return <Navigate to="/status" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function Meta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const t = document.createElement("template");
    t.innerHTML = metadata(pathname);
    document.head.querySelectorAll("[data-seo]").forEach((el) => el.remove());
    document.head.append(t.content);
  }, [pathname]);
  return null;
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Meta />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/services"
            element={
              <ProtectedRoute>
                <ServicesCatalogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/services/:serviceId/apply"
            element={
              <ProtectedRoute>
                <ServiceApplyWizardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customers"
            element={
              <ProtectedRoute>
                <CustomersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customers/:customerId"
            element={
              <ProtectedRoute>
                <CustomerDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/drafts"
            element={
              <ProtectedRoute>
                <DraftsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/requests"
            element={
              <ProtectedRoute>
                <ServiceRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/requests/:requestId"
            element={
              <ProtectedRoute>
                <RequestDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments/:paymentId"
            element={
              <ProtectedRoute>
                <PaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/earnings"
            element={
              <ProtectedRoute>
                <EarningsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payouts"
            element={
              <ProtectedRoute>
                <PayoutsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute>
                <SupportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/status"
            element={
              <ProtectedRoute>
                <PartnerStatusPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
