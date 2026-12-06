import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Clock,
  LogOut,
  Menu,
  Search,
  Send,
  Settings,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, emailsApi } from '../services/api';

export function DashboardLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data: stats } = useQuery({
    queryKey: ['emails', 'stats'],
    queryFn: emailsApi.getStats,
    refetchInterval: 10_000,
  });

  useEffect(() => {
    const state = location.state as { bannerMessage?: string } | null;
    if (state?.bannerMessage) {
      setBannerMessage(state.bannerMessage);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const bullBoardUrl = `${API_BASE_URL || ''}/admin/queues`;
  const scheduledCount = stats?.pending ?? 0;
  const sentCount = stats?.sent ?? 0;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col border-r border-slate-100 bg-white transition-transform lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-5 pb-4">
          <button
            type="button"
            onClick={() => {
              navigate('/scheduled');
              setMobileNavOpen(false);
            }}
            className="focus:outline-none"
          >
            <BrandLogo className="h-6 w-auto" />
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile Card + Dropdown */}
        <div ref={menuRef} className="relative px-3 pb-3">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2.5 rounded-xl bg-[#F4F6F8] px-3 py-2.5 text-left transition hover:bg-[#ECEFF3]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7F8EE] text-xs font-bold text-[#00A63E]">
                  {user?.name?.charAt(0).toUpperCase() ?? 'U'}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-slate-900">
                  {user?.name ?? 'User'}
                </p>
                <p className="truncate text-[11px] leading-tight text-slate-500">
                  {user?.email ?? ''}
                </p>
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {profileMenuOpen && (
            <div className="absolute left-3 right-3 top-full z-50 mt-1.5 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileNavOpen(false);
                  navigate('/settings');
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Settings &amp; Senders
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileNavOpen(false);
                  navigate('/search');
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Search className="h-3.5 w-3.5 text-slate-400" />
                Full-Text Search
              </button>
              <a
                href={bullBoardUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setProfileMenuOpen(false)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Activity className="h-3.5 w-3.5 text-slate-400" />
                Bull Board Queues
              </a>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  void logout();
                }}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                {isLoggingOut ? 'Signing out...' : 'Logout'}
              </button>
            </div>
          )}
        </div>

        {/* Compose Outlined Pill Button */}
        <div className="px-3 pb-5">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              navigate('/compose');
            }}
            className="flex w-full items-center justify-center rounded-full border-[1.5px] border-[#16A34A] bg-white px-4 py-2 text-[13px] font-medium text-[#16A34A] transition hover:bg-[#E7F8EE]"
          >
            Compose
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-3">
          <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            CORE
          </p>
          <nav className="space-y-1">
            <NavLink
              to="/scheduled"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition ${
                  isActive
                    ? 'bg-[#E7F8EE] font-semibold text-slate-900'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-slate-500" />
                <span>Scheduled</span>
              </span>
              <span className="text-xs font-medium text-slate-500">
                {scheduledCount.toLocaleString()}
              </span>
            </NavLink>

            <NavLink
              to="/sent"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition ${
                  isActive
                    ? 'bg-[#E7F8EE] font-semibold text-slate-900'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Send className="h-4 w-4 text-slate-500" />
                <span>Sent</span>
              </span>
              <span className="text-xs font-medium text-slate-500">
                {sentCount.toLocaleString()}
              </span>
            </NavLink>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-[250px]">
        {/* Mobile Header Only */}
        <header className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo className="h-5 w-auto" />
          <button
            type="button"
            onClick={() => navigate('/compose')}
            className="rounded-full border border-[#16A34A] px-3 py-1 text-xs font-medium text-[#16A34A]"
          >
            Compose
          </button>
        </header>

        <main className="min-h-screen bg-white px-4 py-4 sm:px-8 sm:py-5">
          {bannerMessage && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-[#16A34A]/20 bg-[#E7F8EE] px-4 py-2.5 text-xs font-medium text-[#15803D]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00A63E]" />
                <span>{bannerMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="text-[#15803D] hover:opacity-75"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <Outlet />
        </main>
      </div>
    </div>
  );
}
