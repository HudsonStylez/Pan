import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, ChevronDown, Home, Lock, Menu, Moon, Sun, X } from 'lucide-react';
import { apiFetch, getAuthToken, setAuthToken } from './api.ts';
import { AuthGate } from './components/AuthGate.tsx';
import { ApplicantWorkspace } from './components/ApplicantWorkspace.tsx';
import { BrandCrest } from './components/BrandCrest.tsx';
import { EligibilityCheckPage } from './components/EligibilityCheckPage.tsx';
import { OutboxDrawer } from './components/OutboxDrawer.tsx';
import { PublicPages } from './components/PublicPages.tsx';
import {
  ContentModeratorConsole,
  FinanceOfficerConsole,
  ReviewerConsole,
  ScreeningOfficerConsole,
  SuperAdminConsole,
} from './components/RoleConsoles.tsx';
import { SupportChatWidget } from './components/SupportChatWidget.tsx';
import { TrustBar } from './components/TrustBar.tsx';
import { formatOffsetBanner, setOffset } from './lib/sim/clock.ts';
import {
  AuthUser,
  EligibilitySeedData,
  PublicBootstrapData,
  PublicRoutePath,
  UserNotification,
} from './types.ts';

const VALID_ROUTES = new Set<PublicRoutePath>([
  '/',
  '/eligibility',
  '/about',
  '/sponsors',
  '/sectors',
  '/business-grant',
  '/school-grant',
  '/how-it-works',
  '/winners',
  '/faq',
  '/contact',
  '/legal/terms',
  '/legal/privacy',
  '/legal/refund-policy',
  '/legal/grant-rules',
  '/portal',
]);

function normalizePath(pathname: string): PublicRoutePath {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return VALID_ROUTES.has(clean as PublicRoutePath) ? (clean as PublicRoutePath) : '/';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('paeegf_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage failure
    }
    return 'light';
  });
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [route, setRoute] = useState<PublicRoutePath>(() =>
    normalizePath(window.location.pathname)
  );
  const [routeHistory, setRouteHistory] = useState<PublicRoutePath[]>(() => [
    normalizePath(window.location.pathname),
  ]);
  const [openMenu, setOpenMenu] = useState<'programme' | 'legal' | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('verifyToken') || undefined;
  });
  const [eligibilitySeed, setEligibilitySeed] = useState<EligibilitySeedData | null>(null);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [outboxOpen, setOutboxOpen] = useState(false);

  // 5-Tap Logo Super Admin PIN Unlock state
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);
  const [adminPinOpen, setAdminPinOpen] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState<string | null>(null);
  const [adminPinLoading, setAdminPinLoading] = useState(false);

  // Notifications & Auto-Navigation state
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [portalTargetSection, setPortalTargetSection] = useState<string | null>(null);
  const [forceChatOpen, setForceChatOpen] = useState(false);
  const [realtimeTick, setRealtimeTick] = useState(0);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('paeegf_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const loadPublic = useCallback(async () => {
    try {
      const data = await apiFetch<PublicBootstrapData>('/api/public/bootstrap');
      setOffset(Number(data.clockOffsetMs) || 0);
      setBootstrap(data);
      setLoadError(null);
    } catch (err: any) {
      setLoadError(err.message || 'Unable to load portal data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const userRef = useRef<AuthUser | null>(null);
  userRef.current = user;

  const loadNotifications = useCallback(async () => {
    if (!userRef.current) {
      setNotifications([]);
      setUnreadNotificationsCount(0);
      return;
    }
    try {
      const data = await apiFetch<{ notifications: UserNotification[]; unreadCount: number }>('/api/notifications');
      setNotifications(data.notifications || []);
      setUnreadNotificationsCount(data.unreadCount || 0);
    } catch {
      // keep silent when offline/uninitialized
    }
  }, []);

  useEffect(() => {
    loadPublic();
    let active = true;
    if (getAuthToken()) {
      apiFetch<{ user: AuthUser }>('/api/auth/me')
        .then((res) => {
          if (active && res?.user) {
            setUser(res.user);
          }
        })
        .catch(() => {
          if (active) {
            setAuthToken(null);
            setUser(null);
          }
        });
    }
    return () => {
      active = false;
    };
  }, [loadPublic]);

  useEffect(() => {
    if (user) {
      loadNotifications();
    } else {
      setNotifications([]);
      setUnreadNotificationsCount(0);
      setNotificationsOpen(false);
    }
  }, [user?.id, user, loadNotifications]);

  // Single deduplicated real-time multi-device Server-Sent Events synchronization
  useEffect(() => {
    const es = new EventSource('/api/events/stream');
    const refreshEvents = [
      'settings:updated',
      'content:updated',
      'winners:updated',
      'cycle:updated',
      'sponsors:updated',
      'payment:updated',
      'users:updated',
      'application:updated',
      'notifications:updated',
      'chat:updated',
      'contestants:updated',
      'referral:updated',
    ];
    const onSyncEvent = () => {
      setRealtimeTick((n) => n + 1);
      loadPublic();
      if (userRef.current) {
        loadNotifications();
      }
      setUser((current) => {
        if (!current) return null;
        apiFetch<{ user: AuthUser }>('/api/auth/me')
          .then((res) => setUser(res.user))
          .catch(() => {
            // keep current session state if transient error
          });
        return current;
      });
    };
    for (const evtName of refreshEvents) {
      es.addEventListener(evtName, onSyncEvent);
    }
    return () => {
      for (const evtName of refreshEvents) {
        es.removeEventListener(evtName, onSyncEvent);
      }
      es.close();
    };
  }, [loadPublic, loadNotifications]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
      setOpenMenu(null);
      setMobileNavOpen(false);
      setNotificationsOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setNotificationsOpen(false);
        setMobileNavOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setNotificationsOpen(false);
        setMobileNavOpen(false);
        setAdminPinOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  function navigate(path: PublicRoutePath) {
    setOpenMenu(null);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    setRouteHistory((prev) => (prev[prev.length - 1] === path ? prev : [...prev.slice(-14), path]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    setOpenMenu(null);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    if (routeHistory.length > 1) {
      const nextHistory = routeHistory.slice(0, -1);
      const prevRoute = nextHistory[nextHistory.length - 1] || '/';
      setRouteHistory(nextHistory);
      if (window.location.pathname !== prevRoute) {
        window.history.pushState({}, '', prevRoute);
      }
      setRoute(prevRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate('/');
  }

  function handleLogoTap() {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) {
      window.clearTimeout(logoTapTimerRef.current);
    }
    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      setAdminPinInput('');
      setAdminPinError(null);
      setAdminPinOpen(true);
      return;
    }
    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 2500);
    if (logoTapCountRef.current === 1) {
      navigate('/');
    }
  }

  async function handleAdminPinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(adminPinInput)) {
      setAdminPinError('Enter your 4-digit Super Admin PIN.');
      return;
    }
    setAdminPinLoading(true);
    setAdminPinError(null);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/admin-pin', {
        method: 'POST',
        body: JSON.stringify({ pin: adminPinInput }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      setAdminPinOpen(false);
      setAdminPinInput('');
      navigate('/portal');
      loadPublic();
    } catch (err: any) {
      setAdminPinError(err.message || 'Invalid 4-digit passcode.');
    } finally {
      setAdminPinLoading(false);
    }
  }

  async function handleNotificationClick(n: UserNotification) {
    setNotificationsOpen(false);
    if (user) {
      apiFetch('/api/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ notificationId: n.id }),
      })
        .then(() => loadNotifications())
        .catch(() => {});
    }
    if (n.targetSection === 'chat') {
      setForceChatOpen(true);
    } else if (n.targetSection) {
      setPortalTargetSection(n.targetSection);
    }
    const targetRoute = VALID_ROUTES.has(n.targetRoute as PublicRoutePath)
      ? (n.targetRoute as PublicRoutePath)
      : '/portal';
    navigate(targetRoute);
  }

  function handleSignOut() {
    setAuthToken(null);
    setUser(null);
    setVerificationToken(undefined);
    setOutboxOpen(false);
    setPortalTargetSection(null);
    setNotifications([]);
    setUnreadNotificationsCount(0);
    setNotificationsOpen(false);
    navigate('/');
  }

  const openCycle =
    bootstrap?.cycles.find((c) => c.status === 'OPEN') || null;
  const upcomingCycle =
    bootstrap?.upcomingCycle ||
    bootstrap?.cycles.find((c) => c.status === 'DRAFT' || c.status === 'OPEN') ||
    null;
  const clockOffsetMs = bootstrap?.clockOffsetMs || 0;
  const clockBannerText =
    clockOffsetMs !== 0
      ? bootstrap?.offsetBanner || formatOffsetBanner(clockOffsetMs)
      : '';

  const isProgrammeRoute = [
    '/eligibility',
    '/about',
    '/business-grant',
    '/school-grant',
    '/sectors',
    '/sponsors',
    '/contact',
  ].includes(route);
  const isLegalRoute = route === '/faq' || route.startsWith('/legal/');

  return (
    <div className="min-h-screen flex flex-col text-[#0D1B17] dark:text-[#F2F6F5]">
      {/* Sticky Unified Emerald-Frost Navigation Header */}
      <header
        ref={headerRef}
        className="no-print sticky top-0 z-40 border-b border-emerald-950/15 dark:border-emerald-400/20 bg-white/92 dark:bg-[#06110E]/92 backdrop-blur-2xl shadow-[0_6px_24px_-8px_rgba(7,56,35,0.14)] dark:shadow-[0_8px_28px_-8px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileNavOpen}
              className="lg:hidden btn-secondary !min-h-10 !px-2.5 !py-2 shrink-0"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogoTap}
              className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group select-none"
            >
              <BrandCrest className="w-9 h-9 shrink-0 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base lg:text-lg font-bold uppercase tracking-[0.06em] text-[#0D1B17] dark:text-white truncate leading-tight">
                  Pan-African Grant Foundation
                </div>
                <div className="text-[11px] font-mono font-medium text-[#92400E] dark:text-amber-300 hidden sm:block tracking-wide">
                  Continental &amp; Diaspora Endowment
                </div>
              </div>
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-1.5 text-sm font-semibold relative">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                route === '/'
                  ? 'bg-[#0B5335]/12 text-[#0B5335] border-emerald-900/25 shadow-xs dark:bg-emerald-400/18 dark:text-emerald-200 dark:border-emerald-400/35'
                  : 'border-transparent text-[#1E352D] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-200 dark:hover:bg-white/8'
              }`}
            >
              Home
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'programme'}
                onClick={() => setOpenMenu(openMenu === 'programme' ? null : 'programme')}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                  openMenu === 'programme' || isProgrammeRoute
                    ? 'bg-[#0B5335]/12 text-[#0B5335] border-emerald-900/25 shadow-xs dark:bg-emerald-400/18 dark:text-emerald-200 dark:border-emerald-400/35'
                    : 'border-transparent text-[#1E352D] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-200 dark:hover:bg-white/8'
                }`}
              >
                Programme
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'programme' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'programme' && (
                <div className="absolute left-0 top-full mt-2.5 w-68 rounded-2xl bento-glass py-2 z-50 border border-emerald-950/20 dark:border-emerald-400/25 shadow-2xl">
                  {(
                    [
                      ['/eligibility', 'Check Eligibility (Free)'],
                      ['/about', 'About & Team'],
                      ['/business-grant', 'Business Grant (35 Monthly Slots)'],
                      ['/school-grant', 'School Grant (15 Monthly Slots)'],
                      ['/sectors', 'Eight Grant Sectors'],
                      ['/sponsors', 'Sponsors & Partners'],
                      ['/contact', 'Contact Secretariat'],
                    ] as const
                  ).map(([path, label]) => (
                    <button
                      key={path}
                      type="button"
                      onClick={() => navigate(path)}
                      className={`block w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        route === path
                          ? 'bg-[#0B5335]/12 text-[#0B5335] dark:bg-emerald-400/18 dark:text-emerald-200'
                          : 'text-[#0D1B17] dark:text-stone-100 hover:bg-emerald-950/8 dark:hover:bg-emerald-400/12'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/how-it-works')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                route === '/how-it-works'
                  ? 'bg-[#0B5335]/12 text-[#0B5335] border-emerald-900/25 shadow-xs dark:bg-emerald-400/18 dark:text-emerald-200 dark:border-emerald-400/35'
                  : 'border-transparent text-[#1E352D] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-200 dark:hover:bg-white/8'
              }`}
            >
              How It Works
            </button>

            <button
              type="button"
              onClick={() => navigate('/winners')}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                route === '/winners'
                  ? 'bg-[#0B5335]/12 text-[#0B5335] border-emerald-900/25 shadow-xs dark:bg-emerald-400/18 dark:text-emerald-200 dark:border-emerald-400/35'
                  : 'border-transparent text-[#1E352D] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-200 dark:hover:bg-white/8'
              }`}
            >
              Winners
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'legal'}
                onClick={() => setOpenMenu(openMenu === 'legal' ? null : 'legal')}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                  openMenu === 'legal' || isLegalRoute
                    ? 'bg-[#0B5335]/12 text-[#0B5335] border-emerald-900/25 shadow-xs dark:bg-emerald-400/18 dark:text-emerald-200 dark:border-emerald-400/35'
                    : 'border-transparent text-[#1E352D] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-200 dark:hover:bg-white/8'
                }`}
              >
                FAQ &amp; Policy
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'legal' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'legal' && (
                <div className="absolute left-0 top-full mt-2.5 w-60 rounded-2xl bento-glass py-2 z-50 border border-emerald-950/20 dark:border-emerald-400/25 shadow-2xl">
                  {(
                    [
                      ['/faq', 'FAQ (Fees, Reroll & Clearing)'],
                      ['/legal/terms', 'Terms of Participation'],
                      ['/legal/privacy', 'Privacy Charter'],
                      ['/legal/refund-policy', 'Refund & Rotation Policy'],
                      ['/legal/grant-rules', 'Grant Rules'],
                    ] as const
                  ).map(([path, label]) => (
                    <button
                      key={path}
                      type="button"
                      onClick={() => navigate(path)}
                      className={`block w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        route === path
                          ? 'bg-[#0B5335]/12 text-[#0B5335] dark:bg-emerald-400/18 dark:text-emerald-200'
                          : 'text-[#0D1B17] dark:text-stone-100 hover:bg-emerald-950/8 dark:hover:bg-emerald-400/12'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Notification Bell Scoped Strictly to Authenticated User & Admin Dashboards */}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  aria-label="Open dashboard notifications"
                  className="btn-secondary !min-h-10 !px-3 !py-2 relative"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    <div
                      aria-hidden="true"
                      onClick={() => setNotificationsOpen(false)}
                      className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px]"
                    />
                    <div
                      role="dialog"
                      aria-label="Dashboard notifications"
                      className="fixed inset-x-3 top-[68px] sm:inset-auto sm:right-6 sm:top-[68px] sm:w-[400px] max-h-[75vh] flex flex-col rounded-3xl bento-glass shadow-2xl border border-emerald-950/20 dark:border-emerald-400/25 overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-emerald-950/12 dark:border-white/12 flex items-center justify-between gap-2 shrink-0 bg-white/95 dark:bg-[#081512]/95">
                        <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                          {user.role === 'SUPER_ADMIN'
                            ? 'Admin Operations & User Alerts'
                            : 'Cohort & Dashboard Alerts'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {unreadNotificationsCount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                apiFetch('/api/notifications/read', { method: 'POST', body: JSON.stringify({}) })
                                  .then(() => loadNotifications())
                                  .catch(() => {})
                              }
                              className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#0B5335]/30 bg-emerald-950/5 text-[#0B5335] hover:bg-emerald-950/10 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/20 transition-colors cursor-pointer"
                            >
                              Mark all read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotificationsOpen(false)}
                            aria-label="Close notifications"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-emerald-950/15 dark:border-white/15 text-[#0D1B17] dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-y-auto divide-y divide-emerald-950/10 dark:divide-white/10 bg-white/92 dark:bg-[#071310]/92">
                        {notifications.length === 0 ? (
                          <div className="p-5 text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                            No active notifications yet. Updates on registration dates, 200-slot openings, and winner disbursements appear here.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className={`w-full text-left px-4 py-3.5 hover:bg-emerald-950/6 dark:hover:bg-emerald-400/12 transition-colors cursor-pointer space-y-1 ${
                                n.isRead ? 'opacity-75' : 'bg-emerald-50/75 dark:bg-emerald-950/30'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                                <span
                                  className={`font-semibold ${
                                    n.category === 'ADMIN_UPDATE'
                                      ? 'text-red-700 dark:text-red-300'
                                      : 'text-[#92400E] dark:text-amber-300'
                                  }`}
                                >
                                  {n.category === 'ADMIN_UPDATE' ? 'ADMIN UPDATE' : n.category.replace(/_/g, ' ')}
                                </span>
                                <span className="text-[#2F4942] dark:text-stone-400">
                                  {n.targetRoute === '/portal' ? 'Open Portal' : 'View Page'}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                                {n.title}
                              </div>
                              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                                {n.body}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'deep dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'Dark Emerald' : 'Light Frost'} theme`}
              className="btn-secondary !min-h-10 !px-3 !py-2 !text-xs"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#0B5335]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                {route !== '/portal' ? (
                  <button
                    type="button"
                    onClick={() => navigate('/portal')}
                    className="btn-primary !min-h-10 !px-4 !py-2 !text-xs"
                  >
                    Open Console
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-secondary !min-h-10 !px-4 !py-2 !text-xs"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('login');
                  navigate('/portal');
                }}
                className="btn-primary !min-h-10 !px-4 !py-2 !text-xs"
              >
                Apply / Sign In
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Mobile Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-emerald-950/15 dark:border-emerald-400/20 px-4 py-3 space-y-1 bg-white/96 dark:bg-[#071310]/96 backdrop-blur-2xl shadow-lg">
            {(
              [
                ['/', 'Home'],
                ['/eligibility', 'Check Eligibility (Free)'],
                ['/business-grant', 'Business Grant'],
                ['/school-grant', 'School Grant'],
                ['/sectors', 'Eight Grant Sectors'],
                ['/sponsors', 'Sponsors & Partners'],
                ['/how-it-works', 'How It Works'],
                ['/winners', 'Winners'],
                ['/faq', 'FAQ & Rotating Policy'],
                ['/legal/refund-policy', 'Refund & Payment Security'],
                ['/contact', 'Contact Secretariat'],
              ] as const
            ).map(([path, label]) => (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  route === path
                    ? 'bg-[#0B5335]/12 text-[#0B5335] dark:bg-emerald-400/18 dark:text-emerald-200'
                    : 'text-[#0D1B17] dark:text-stone-100 hover:bg-emerald-950/8 dark:hover:bg-emerald-400/12'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Admin-Only Calendar Sync Banner when Admin sets a non-zero audit window */}
      {user?.role === 'SUPER_ADMIN' && clockBannerText && (
        <div className="no-print border-b border-amber-500/30 bg-amber-100/80 dark:bg-amber-950/60 backdrop-blur-md text-amber-950 dark:text-amber-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-4 text-xs font-mono font-semibold tabular-nums">
            <span>{clockBannerText}</span>
            <span className="text-[11px] font-sans font-normal text-amber-900 dark:text-amber-200/80">
              Admin Cohort Calendar Override Active
            </span>
          </div>
        </div>
      )}

      {/* Persistent Above-the-Fold Trust Bar on Every Page */}
      {bootstrap && (
        <TrustBar
          legal={bootstrap.settings.legal_identity}
          openCycle={openCycle}
          upcomingCycle={upcomingCycle}
          monthlyCohort={bootstrap.monthlyCohort}
        />
      )}

      {/* Persistent Route Backtrack & Home Sub-Bar on non-Home pages */}
      {route !== '/' && (
        <div className="no-print border-b border-emerald-950/10 dark:border-white/10 bg-white/75 dark:bg-[#081512]/75 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goBack}
                className="btn-secondary !min-h-8 !px-3 !py-1 !text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[#2F4942] dark:text-stone-300 hover:text-[#0B5335] dark:hover:text-emerald-300 transition-colors cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Home
              </button>
            </div>
            <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400 truncate">
              {route === '/portal'
                ? 'Grant Portal'
                : route.startsWith('/legal/')
                  ? `Policy · ${route.replace('/legal/', '').replace(/-/g, ' ')}`
                  : route.replace('/', '').replace(/-/g, ' ')}
            </span>
          </div>
        </div>
      )}

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-sm font-medium text-[#2F4942] dark:text-stone-300">
            Loading Pan-African Grant Foundation registry...
          </div>
        ) : loadError || !bootstrap ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
            <div className="rounded-3xl bento-glass p-8 space-y-4 border-red-400/50">
              <h1 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                Portal Connection Notice
              </h1>
              <p className="text-xs text-red-800 dark:text-red-300">
                {loadError || 'Database initialization pending.'}
              </p>
              <button
                type="button"
                onClick={loadPublic}
                className="btn-primary !text-xs !px-4 !py-2.5"
              >
                Retry Connection
              </button>
            </div>
          </div>
        ) : user &&
          Array.isArray(user.allowedRoutes) &&
          user.allowedRoutes.length > 0 &&
          !user.allowedRoutes.includes(route) ? (
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
            <div className="bento-glass rounded-3xl p-8 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                Route Access Customized by Administrator
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Your account access has been focused on specific portal pages. Select one of your
                available views below or reach Foundation support at{' '}
                {bootstrap.settings.legal_identity.supportEmail}.
              </p>
              <div className="flex flex-wrap gap-2">
                {user.allowedRoutes.map((allowed) => (
                  <button
                    key={allowed}
                    type="button"
                    onClick={() => navigate(allowed as PublicRoutePath)}
                    className="btn-primary !text-xs !px-4 !py-2"
                  >
                    Open {allowed}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : route === '/eligibility' ? (
          <EligibilityCheckPage
            africanCountries={bootstrap.africanCountries}
            paymentConfig={bootstrap.settings.payment_clearing_config}
            onNavigate={navigate}
            onBack={goBack}
            onPassToPortal={(seed) => {
              setEligibilitySeed(seed);
              setAuthInitialMode('register');
              navigate('/portal');
            }}
          />
        ) : route !== '/portal' ? (
          <PublicPages route={route} data={bootstrap} onNavigate={navigate} />
        ) : !user ? (
          <AuthGate
            hasSuperAdmin={bootstrap.hasSuperAdmin}
            initialMode={authInitialMode}
            onNavigateEligibility={() => navigate('/eligibility')}
            onAuthenticated={(authedUser, tokenHint) => {
              setUser(authedUser);
              if (tokenHint) setVerificationToken(tokenHint);
              loadPublic();
            }}
          />
        ) : user.role === 'SUPER_ADMIN' ? (
          <SuperAdminConsole
            onPublicRefresh={loadPublic}
            onOpenOutbox={() => setOutboxOpen(true)}
            targetSection={portalTargetSection}
            onConsumeTargetSection={() => setPortalTargetSection(null)}
          />
        ) : user.role === 'FINANCE_OFFICER' ? (
          <FinanceOfficerConsole onOpenOutbox={() => setOutboxOpen(true)} />
        ) : user.role === 'SCREENING_OFFICER' ? (
          <ScreeningOfficerConsole onOpenOutbox={() => setOutboxOpen(true)} />
        ) : user.role === 'REVIEWER' ? (
          <ReviewerConsole onOpenOutbox={() => setOutboxOpen(true)} />
        ) : user.role === 'CONTENT_MODERATOR' ? (
          <ContentModeratorConsole
            onPublicRefresh={loadPublic}
            onOpenOutbox={() => setOutboxOpen(true)}
          />
        ) : (
          <ApplicantWorkspace
            user={user}
            cycles={bootstrap.cycles}
            africanCountries={bootstrap.africanCountries}
            paymentConfig={bootstrap.settings.payment_clearing_config}
            formRules={bootstrap.settings.form_rules}
            supportEmail={bootstrap.settings.legal_identity.supportEmail}
            initialVerificationToken={verificationToken}
            eligibilitySeed={eligibilitySeed}
            monthlyCohort={bootstrap.monthlyCohort}
            targetSection={portalTargetSection}
            onConsumeTargetSection={() => setPortalTargetSection(null)}
            realtimeTick={realtimeTick}
            onUserUpdated={setUser}
            onOpenOutbox={() => setOutboxOpen(true)}
          />
        )}
      </main>

      {/* 5-Tap Logo 4-Digit Super Admin PIN Modal */}
      {adminPinOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bento-glass p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#0B5335] dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                    Secretariat Admin Access
                  </h2>
                  <p className="text-[11px] text-[#2F4942] dark:text-stone-300">
                    Enter 4-digit Super Admin PIN
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Admin PIN dialog"
                onClick={() => setAdminPinOpen(false)}
                className="btn-secondary !min-h-9 !px-2 !py-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {adminPinError && (
              <div className="rounded-xl border border-red-400/50 bg-red-50/90 dark:bg-red-950/50 px-3 py-2 text-xs text-red-800 dark:text-red-200">
                {adminPinError}
              </div>
            )}

            <form onSubmit={handleAdminPinSubmit} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={adminPinInput}
                onChange={(e) => setAdminPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full glass-input rounded-2xl px-4 py-3 text-center text-2xl font-mono tracking-[0.65em]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminPinOpen(false)}
                  className="btn-secondary flex-1 !py-2.5 !text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adminPinLoading || adminPinInput.length !== 4}
                  className="btn-primary flex-1 !py-2.5 !text-xs"
                >
                  {adminPinLoading ? 'Verifying...' : 'Unlock Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin-Controlled Collapsible Cloud Support Chat */}
      <SupportChatWidget
        user={user}
        forceOpen={forceChatOpen}
        onForceOpenConsumed={() => setForceChatOpen(false)}
        refreshSignal={realtimeTick}
      />

      {user && (
        <OutboxDrawer
          open={outboxOpen}
          user={user}
          onClose={() => setOutboxOpen(false)}
          onVerifiedFromOutbox={async () => {
            try {
              const me = await apiFetch<{ user: AuthUser }>('/api/auth/me');
              setUser(me.user);
            } catch {
              // ignore transient reload
            }
          }}
        />
      )}
    </div>
  );
}
