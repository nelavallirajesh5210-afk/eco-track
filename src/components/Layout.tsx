import React, { useState } from 'react';
import {
  LayoutGrid,
  PlusCircle,
  BarChart3,
  Compass,
  Target,
  Award,
  Settings,
  Menu,
  X,
  Plus,
  LogOut,
  LogIn,
  Moon,
  Sun,
} from 'lucide-react';
import type { DataMode, NavSection, UserSettings } from '../types/ecotrack';
import { useTheme } from '../context/ThemeContext';
import { UserAvatar } from './UserAvatar';

interface LayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  settings: UserSettings;
  dataMode: DataMode;
  personalCount: number;
  isAuthenticated: boolean;
  userPhotoUrl?: string | null;
  authBusy?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onQuickLog: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { id: 'track', label: 'Track Activity', shortLabel: 'Track', icon: PlusCircle },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'coach', label: 'Reduction Coach', shortLabel: 'Coach', icon: Compass },
  { id: 'budget', label: 'Carbon Budget', shortLabel: 'Budget', icon: Target },
  { id: 'achievements', label: 'Achievements', shortLabel: 'Badges', icon: Award },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_BAR_IDS: NavSection[] = ['dashboard', 'track', 'analytics', 'budget'];

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Overview',
    subtitle: 'Your live carbon footprint, budget progress, and priority actions',
  },
  track: {
    title: 'Track Activity',
    subtitle: 'Log transportation, food, or electricity usage with real-time CO₂e calculation',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Historical trends, category breakdowns, and exportable activity history',
  },
  coach: {
    title: 'Reduction Coach',
    subtitle: 'Personalized analysis, estimated savings, and reduction goals from your own logs',
  },
  budget: {
    title: 'Carbon Budget',
    subtitle: 'Emission targets, category limits, and monthly reduction simulator',
  },
  achievements: {
    title: 'Achievements',
    subtitle: 'Milestones and streaks built from your consistent tracking',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Profile, appearance, security, linked accounts, and saved data',
  },
};

const DATA_MODE_TEXT: Record<DataMode, string> = {
  demo: 'Demo preview data',
  personal: 'Personal entries only',
  combined: 'Personal + demo data',
};

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div className="w-8 h-8 rounded-xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center shrink-0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3C7.03 3 3 7.03 3 12c0 4.97 4.03 9 9 9 4.97 0 9-4.03 9-9"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path d="M20 4c-5.5 0-9.5 3.6-10 9.5 5.9-.5 9.5-4.5 10-9.5Z" fill="currentColor" />
        </svg>
      </div>
      <span className="font-display font-bold text-[18px] tracking-tight text-[#102018] dark:text-[#EDF4EF] whitespace-nowrap">
        EcoTrack
      </span>
    </div>
  );
}

export function Layout({
  activeSection,
  onNavigate,
  settings,
  dataMode,
  personalCount,
  isAuthenticated,
  userPhotoUrl,
  authBusy = false,
  onSignIn,
  onSignOut,
  onQuickLog,
  children,
}: LayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const meta = SECTION_TITLES[activeSection];
  const avatarSrc = isAuthenticated ? settings.photoURL ?? null : null;
  const avatarLabel = isAuthenticated ? settings.displayName : 'Demo Visitor';

  const handleSelect = (section: NavSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#0E1A14] border-r border-[#E2E8E0] dark:border-[#1E3126] transition-colors">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E8EEE9] dark:border-[#1E3126] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4CAF70] rounded-lg"
          aria-label="Go to EcoTrack Overview"
        >
          <BrandMark />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 -mr-2 text-[#55685C] dark:text-[#9CB0A2] hover:text-[#102018] dark:hover:text-white rounded-lg"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4CAF70] ${
                isActive
                  ? 'bg-[#123D2A] text-white shadow-sm'
                  : 'text-[#4A5D51] dark:text-[#A6B9AC] hover:bg-[#F2F6F2] dark:hover:bg-[#15251D] hover:text-[#102018] dark:hover:text-[#EDF4EF]'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                  isActive ? 'text-[#C6F36B]' : 'text-[#6C7F72] dark:text-[#7E9686]'
                }`}
              />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F36B] shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E8EEE9] dark:border-[#1E3126] space-y-3 shrink-0">
        <div className="px-2.5 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#13221B] border border-[#E6ECE7] dark:border-[#203428] text-[12px] leading-relaxed">
          <div className="font-semibold text-[#102018] dark:text-[#EDF4EF]">
            {DATA_MODE_TEXT[dataMode]}
          </div>
          <div className="tabular-nums text-[#66776B] dark:text-[#96AA9C]">
            {isAuthenticated
              ? `${personalCount} saved ${personalCount === 1 ? 'entry' : 'entries'}`
              : 'Read-only preview'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#F2F6F2] dark:hover:bg-[#15251D] transition-colors text-left"
        >
          <UserAvatar src={avatarSrc} displayName={avatarLabel} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF] truncate">
              {avatarLabel}
            </div>
            <div className="text-[12px] text-[#66776B] dark:text-[#96AA9C] truncate">
              {isAuthenticated ? settings.email || 'Cloud account' : 'Not signed in'}
            </div>
          </div>
        </button>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSignOut();
            }}
            disabled={authBusy}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-[#55685C] dark:text-[#A6B9AC] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1414] transition-colors disabled:opacity-50"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSignIn();
            }}
            disabled={authBusy}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-50"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>Sign in / Register</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9F6] dark:bg-[#0A1410] text-[#102018] dark:text-[#EDF4EF] transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Dismiss navigation overlay"
            className="fixed inset-0 bg-[#07160F]/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[84vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#0E1A14]/90 backdrop-blur-md border-b border-[#E2E8E0] dark:border-[#1E3126] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#4A5D51] dark:text-[#B4C7BA] hover:bg-[#F2F6F2] dark:hover:bg-[#17281F] rounded-xl shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[14px] whitespace-nowrap">
                <span className="hidden sm:inline text-[#6C7F72] dark:text-[#869B8D]">EcoTrack</span>
                <span className="hidden sm:inline text-[#C9D5CB] dark:text-[#2D4437]" aria-hidden="true">
                  /
                </span>
                <h1 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF] truncate">
                  {meta.title}
                </h1>
              </div>
              <p className="hidden md:block text-[12px] text-[#66776B] dark:text-[#96AA9C] truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-xl border border-[#E2E8E0] dark:border-[#23372B] bg-[#F7F9F6] dark:bg-[#13221B] text-[#4A5D51] dark:text-[#C5D6CA] hover:bg-[#EAEFEA] dark:hover:bg-[#1A2D23] transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onQuickLog}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Log Activity</span>
              <span className="sm:hidden">Log</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('settings')}
              aria-label={isAuthenticated ? `Open profile settings for ${avatarLabel}` : 'Sign in to manage profile'}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#4CAF70] hover:opacity-90 transition-opacity shrink-0"
            >
              <UserAvatar src={avatarSrc} displayName={avatarLabel} size="sm" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full min-w-0 overflow-x-clip max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#0E1A14]/95 backdrop-blur-md border-t border-[#E2E8E0] dark:border-[#1E3126] grid grid-cols-5 px-1"
      >
        {MOBILE_BAR_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#123D2A] dark:text-[#C6F36B]'
                  : 'text-[#66776B] dark:text-[#8CA092]'
              }`}
            >
              <span
                className={`p-1 rounded-lg transition-colors ${
                  active ? 'bg-[#123D2A]/10 dark:bg-[#C6F36B]/15' : ''
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#66776B] dark:text-[#8CA092]"
          aria-label="Open full navigation menu"
        >
          <span className="p-1 rounded-lg">
            <Menu className="w-[18px] h-[18px]" />
          </span>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
