/**
 * DM Auto - Main Application (cleaned)
 *
 * Удалено по требованию:
 *  - Кабинет: Orders, Watchlist (VIN-tracking), Invoices, Contracts, Shipping,
 *             Timeline, Deposits, Payment-Success, Financials
 *  - Админ: Deals/Deal360/DealWorkspace, Legal/Deposits, Finance360, Delivery360,
 *           Operations360, Forecasting360, Contract360, Executive, ActionCenter,
 *           NotificationCenter, CustomerPortal, Staff, Payments (Stripe),
 *           Services, Tracking (VesselFinder, Shipments, Exceptions, ExtClients),
 *           OwnerPaymentDashboard, InvoiceReminders, ContractsAccounting,
 *           Routing/Cadences/ScoreRules, Predictive Leads, KPI, CallBoard,
 *           StaffSessions, Risk, Journey, Escalations, Control hub,
 *           Team/* и Manager/* воркспейсы (роли менеджер/тимлид)
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from 'sonner';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { LanguageProvider } from './i18n';
import { CabinetThemeProvider } from './context/CabinetThemeContext';

// Public site
import PublicLayout from './components/public/PublicLayout';
import ScrollToTop from './components/ScrollToTop';
import { initTracker } from './lib/tracker';
import { GetInTouchProvider } from './components/public/GetInTouchModal';
import './components/public/GetInTouchModal.css';
import { PolicyModalProvider } from './components/public/PolicyModal';
import './components/public/PolicyModal.css';
import FigmaHomePage from './figma_home';
import VinCheckPage from './pages/public/VinCheckPage';
import CalculatorPage from './pages/public/CalculatorPage';
import CatalogPage from './pages/public/CatalogPage';
import CustomerLoginPage, { CustomerAuthProvider, AuthCallback } from './pages/public/CustomerAuth';
import SingleCarPage from './pages/public/SingleCarPage/SingleCarPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';
import { CollectionsPage, CollectionDetailPage } from './pages/public/CollectionsPage';
import AboutPage from './pages/public/AboutPage';
import ContactsPage from './pages/public/ContactsPage';
import BlogPage from './pages/public/BlogPage';
import BlogArticlePage from './pages/public/BlogArticlePage';
import PolicyPage from './pages/public/PolicyPage';
import QuoteSharePage from './pages/public/QuoteSharePage';
import CookieConsentBanner from './components/public/CookieConsentBanner';

// Admin pages (kept)
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Customers from './pages/Customers';
import Tasks from './pages/Tasks';
import Settings from './pages/Settings'; // noqa — referenced from System hub legacy
import ProxySettings from './pages/ProxySettings';
import ParserControl from './pages/ParserControl';
import ProxyManager from './pages/ProxyManager';
import ParserLogs from './pages/ParserLogs';
import ParserSettings from './pages/ParserSettings';
import ParserTestLab from './pages/ParserTestLab';
import CalculatorAdmin from './pages/CalculatorAdmin';
import Customer360 from './pages/Customer360';
import Lead360 from './pages/Lead360';
import InsightsPage from './pages/InsightsPage';
import ModerationPage from './pages/ModerationPage';
import SourceHealthDashboard from './pages/admin/SourceHealthDashboard';
import VinEngineDashboard from './pages/admin/VinEngineDashboard';
import HistoryReportsAdmin from './pages/admin/HistoryReportsAdmin';
import SecuritySettings from './pages/admin/SecuritySettings';
import NotificationSettings from './pages/admin/NotificationSettings';
import CarfaxAdminPage from './pages/admin/CarfaxAdminPage';
import SystemPage from './pages/admin/SystemPage';
import AdminInfoPage from './pages/admin/AdminInfoPage';
import NotificationsHubPage from './pages/admin/NotificationsHubPage';
import RingostatAdminPage from './pages/admin/RingostatAdminPage';
import AdminSystemSettingsPage from './pages/admin/AdminSystemSettingsPage';
import NotificationsPage from './pages/NotificationsPage';

// Cabinet — оставляем только заявки, фавориты, сравнение, расшаренное, история, профиль
import {
  CabinetLayout,
  CabinetDashboard,
  CabinetRequests,
  CabinetProfile,
  CabinetNotifications,
} from './pages/CustomerCabinet';
import Layout from './components/Layout';

import FavoritesPage from './pages/cabinet/FavoritesPage';
import ComparePage from './pages/cabinet/ComparePage';
import SharedCarsPage from './pages/cabinet/SharedCarsPage';
import HistoryPage from './pages/cabinet/HistoryPage';
import HistoryReportsPage from './pages/cabinet/HistoryReportsPage';

// Security / audit
import LoginAuditPage from './pages/security/LoginAuditPage';
import AdminSecurityPage from './pages/security/AdminSecurityPage';
import ChangePasswordPage from './pages/ChangePasswordPage';

import { initAnalytics } from './utils/analytics';
import './App.css';

if (typeof window !== 'undefined') {
  initAnalytics();
}

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        if (status === 401 && error.config?.url?.includes('/api/auth/me')) {
          logout();
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/auth/me`);
      setUser(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API_URL}/api/auth/login`, { email, password });
    const data = res.data || {};
    if (data.challenge) {
      return { __challenge: true, ...data };
    }
    const { access_token, user } = data;
    localStorage.setItem('token', access_token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    setToken(access_token);
    setUser(user);
    return user;
  };

  const completeChallenge = async (path, body) => {
    const res = await axios.post(`${API_URL}${path}`, body);
    const { access_token, user } = res.data || {};
    if (!access_token) throw new Error('No access_token in challenge response');
    localStorage.setItem('token', access_token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    setToken(access_token);
    setUser(user);
    return user;
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`, {});
    } catch {
      /* ignore */
    }
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, completeChallenge }}>
      {children}
    </AuthContext.Provider>
  );
};

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F7F7F8]">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-[#0A0A0B] border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-sm text-[#71717A]">Loading...</p>
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/cabinet/login" replace />;
  }
  return children;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

function App() {
  useEffect(() => {
    initTracker();
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <CabinetThemeProvider>
            <AuthProvider>
              <CustomerAuthProvider>
                <PolicyModalProvider>
                  <GetInTouchProvider>
                    <Toaster
                      position="top-right"
                      theme="dark"
                      closeButton
                      toastOptions={{
                        classNames: {
                          toast:
                            'bibi-toast !bg-[#1D1D1B] !text-white !border !border-[#3a3a38] !rounded-lg !shadow-[0_12px_40px_rgba(0,0,0,0.6)]',
                          title: '!text-white !font-semibold',
                          description: '!text-[#B0B0B0]',
                          success: '!border-[#FEAE00]/40',
                          error: '!border-red-500/50',
                          info: '!border-[#FEAE00]/30',
                          actionButton: '!bg-[#FEAE00] !text-black !font-semibold hover:!bg-[#FFBF2D]',
                          cancelButton: '!bg-transparent !text-[#B0B0B0] hover:!text-white',
                          closeButton:
                            '!bg-[#2a2a28] !border !border-[#3a3a38] !text-[#B0B0B0] hover:!text-[#FEAE00]',
                        },
                      }}
                    />
                    <Routes>
                      {/* ========== PUBLIC ========== */}
                      <Route path="/" element={<PublicLayout />}>
                        <Route index element={<FigmaHomePage />} />
                      </Route>

                      <Route path="/" element={<PublicLayout />}>
                        <Route path="catalog" element={<CatalogPage />} />
                        <Route path="calculator" element={<CalculatorPage />} />
                        <Route path="cars/:slug" element={<SingleCarPage />} />
                        <Route path="vin-check" element={<VinCheckPage />} />
                        <Route path="vin-check/:vin" element={<VinCheckPage />} />
                        <Route path="vin/:query" element={<SingleCarPage />} />
                        <Route path="search/:query" element={<SingleCarPage />} />
                        <Route path="blog" element={<BlogPage />} />
                        <Route path="blog/:slug" element={<BlogArticlePage />} />
                        <Route path="collections" element={<CollectionsPage />} />
                        <Route path="collections/:slug" element={<CollectionDetailPage />} />
                        <Route path="about" element={<AboutPage />} />
                        <Route path="contacts" element={<ContactsPage />} />
                        <Route path="privacy" element={<PolicyPage policyKey="privacy" />} />
                        <Route path="terms" element={<PolicyPage policyKey="terms" />} />
                        <Route path="cookies" element={<PolicyPage policyKey="cookies" />} />
                        <Route path="conditions" element={<PolicyPage policyKey="conditions" />} />
                      </Route>

                      <Route path="/quote/:shareToken" element={<QuoteSharePage />} />

                      {/* ========== CUSTOMER AUTH ========== */}
                      <Route path="/cabinet/login" element={<CustomerLoginPage />} />
                      <Route path="/cabinet/callback" element={<AuthCallback />} />
                      <Route path="/cabinet/auth/callback" element={<AuthCallback />} />
                      <Route path="/cabinet/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/cabinet/reset-password" element={<ResetPasswordPage />} />

                      {/* ========== CUSTOMER CABINET (only kept blocks) ========== */}
                      <Route path="/cabinet" element={<Navigate to="/cabinet/test_customer_001" replace />} />
                      <Route path="/cabinet/favorites" element={<FavoritesPage />} />
                      <Route path="/cabinet/compare" element={<ComparePage />} />
                      <Route path="/cabinet/history" element={<HistoryPage />} />
                      <Route path="/cabinet/history-reports" element={<HistoryReportsPage />} />

                      <Route path="/cabinet/:customerId" element={<CabinetLayout />}>
                        <Route index element={<CabinetDashboard />} />
                        <Route path="notifications" element={<CabinetNotifications />} />
                        <Route path="favorites" element={<FavoritesPage />} />
                        <Route path="compare" element={<ComparePage />} />
                        <Route path="shared" element={<SharedCarsPage />} />
                        <Route path="history" element={<HistoryPage />} />
                        <Route path="requests" element={<CabinetRequests />} />
                        <Route path="profile" element={<CabinetProfile />} />
                      </Route>

                      {/* ========== ADMIN ========== */}
                      <Route path="/admin/login" element={<Navigate to="/cabinet/login" replace />} />
                      <Route
                        path="/admin"
                        element={
                          <ProtectedRoute>
                            <Layout />
                          </ProtectedRoute>
                        }
                      >
                        <Route index element={<Dashboard />} />
                        <Route path="leads" element={<Leads />} />
                        <Route path="leads/:id" element={<Lead360 />} />
                        <Route path="customers" element={<Customers />} />
                        <Route path="customers/:id/360" element={<Customer360 />} />
                        <Route path="tasks" element={<Tasks />} />

                        {/* Calculator */}
                        <Route path="calculator" element={<CalculatorAdmin />} />

                        {/* VIN parsers (оставлены) */}
                        <Route path="proxy-settings" element={<ProxySettings />} />
                        <Route path="parser" element={<ParserControl />} />
                        <Route path="parsers" element={<Navigate to="/admin/parser?tab=ingestion" replace />} />
                        <Route path="parser-control-legacy" element={<ParserControl />} />
                        <Route path="parser/proxies" element={<ProxyManager />} />
                        <Route path="parser/logs" element={<ParserLogs />} />
                        <Route path="parser/settings" element={<ParserSettings />} />
                        <Route path="parser-mesh/test" element={<ParserTestLab />} />
                        <Route path="parser/chrome-extension" element={<Navigate to="/admin/parser?tab=extension" replace />} />
                        <Route path="source-health" element={<SourceHealthDashboard />} />
                        <Route path="vin-engine" element={<VinEngineDashboard />} />

                        {/* Insights / Moderation */}
                        <Route path="insights" element={<InsightsPage />} />
                        <Route path="analytics" element={<Navigate to="/admin/insights?tab=traffic" replace />} />
                        <Route path="moderation" element={<ModerationPage />} />
                        <Route path="listings/moderation" element={<ModerationPage />} />

                        {/* Notifications */}
                        <Route path="notifications" element={<NotificationsPage />} />
                        <Route path="notification-settings" element={<NotificationSettings />} />
                        <Route path="settings/notifications" element={<NotificationsHubPage />} />

                        {/* Security */}
                        <Route path="security" element={<AdminSecurityPage />} />
                        <Route path="security-legacy" element={<SecuritySettings />} />
                        <Route path="login-audit" element={<LoginAuditPage scope="admin" />} />
                        <Route path="profile/password" element={<ChangePasswordPage />} />

                        {/* History / Carfax / Ringostat */}
                        <Route path="history-reports" element={<HistoryReportsAdmin />} />
                        <Route path="carfax" element={<CarfaxAdminPage />} />
                        <Route path="ringostat" element={<RingostatAdminPage />} />

                        {/* System / Settings */}
                        <Route path="settings" element={<SystemPage />} />
                        <Route path="settings/auth" element={<Navigate to="/admin/settings?tab=auth" replace />} />
                        <Route path="info" element={<AdminInfoPage />} />
                        <Route path="system-settings" element={<AdminSystemSettingsPage />} />
                        <Route path="workers" element={<Navigate to="/admin/settings?tab=workers" replace />} />

                        {/* Catch-all */}
                        <Route path="*" element={<Navigate to="/admin" replace />} />
                      </Route>

                      <Route path="/login" element={<Navigate to="/cabinet/login" replace />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    <CookieConsentBanner />
                  </GetInTouchProvider>
                </PolicyModalProvider>
              </CustomerAuthProvider>
            </AuthProvider>
          </CabinetThemeProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}

export default App;
export { API_URL };
