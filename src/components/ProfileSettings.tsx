import React, {useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  Compass,
  Contrast,
  HardDrive,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  DisplayTheme,
  TOWNS,
  TOWN_NEIGHBORHOODS,
  UserRole,
  mapCityToTownId,
} from '../data/antilostData';
import {useAuth} from '../context/AuthContext';
import {OfflineStorageSummary} from '../hooks/useAntilostStore';

interface ProfileSettingsProps {
  lowDataMode: boolean;
  onToggleLowData: () => void;
  storageSummary: OfflineStorageSummary;
  onClearOfflinePacks: () => void;
  onReplayOnboarding: () => void;
}

const THEME_OPTIONS: {
  id: DisplayTheme;
  label: string;
  caption: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'daylight', label: 'Warm Cream', caption: 'Default indoor & shade', icon: Sun},
  {
    id: 'high-contrast',
    label: 'High-Contrast',
    caption: 'Bright outdoor sun',
    icon: Contrast,
  },
  {id: 'dark', label: 'Dark Mode', caption: 'Night commutes', icon: Moon},
];

function formatKb(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`;
  }
  return `${kb} KB`;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({
  lowDataMode,
  onToggleLowData,
  storageSummary,
  onClearOfflinePacks,
  onReplayOnboarding,
}) => {
  const {user, theme, setTheme, updateProfile, switchRoleDemo, logout} = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [city, setCity] = useState(user?.city ?? 'Ilorin');
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood ?? '');
  const [targetRole, setTargetRole] = useState<UserRole>(user?.role ?? 'traveler');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const suggestedAreas = useMemo(() => {
    const townId = mapCityToTownId(city);
    return TOWN_NEIGHBORHOODS[townId] ?? [];
  }, [city]);

  if (!user) return null;

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedNotice(null);

    if (!fullName.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!city.trim()) {
      setFormError('Please specify your city or town.');
      return;
    }
    if (targetRole === 'indigene' && !neighborhood.trim()) {
      setFormError('Add your primary neighborhood to upgrade to Indigene Contributor.');
      return;
    }

    const roleChanged = targetRole !== user.role;
    updateProfile({
      fullName,
      city,
      neighborhood: targetRole === 'indigene' ? neighborhood : user.neighborhood,
      role: targetRole,
    });

    setSavedNotice(
      roleChanged
        ? targetRole === 'indigene'
          ? 'Upgraded to Indigene Contributor Hub.'
          : 'Switched to Traveler Home Dashboard.'
        : 'Profile details saved on this device.',
    );
  };

  return (
    <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Profile Identity & Role Switch/Upgrade */}
      <div className="lg:col-span-7 space-y-6">
        {/* Identity Summary Card */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] flex items-center justify-center text-lg font-bold shrink-0">
              {initials || 'AL'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--accent-primary)]">
                  {user.role === 'indigene' ? 'Indigene Contributor' : 'Traveler'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{user.isGuest ? 'Guest Session' : user.identifier}</span>
              </div>
              <h2 className="mt-0.5 text-xl font-bold text-[var(--text-primary)] truncate">
                {user.fullName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {user.neighborhood ? `${user.neighborhood}, ${user.city}` : user.city}
              </p>
            </div>
          </div>

          {/* Quick Role Switch for Testing (Both Roles) */}
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                Quick Role Switch (Demo)
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {user.role === 'indigene'
                  ? 'Flip to Traveler view to verify your uploaded landmarks & fares appear live in the feed.'
                  : 'Flip to Indigene Contributor Hub to snap landmarks, verify fares, and manage uploads.'}
              </p>
            </div>
            <button
              type="button"
              onClick={switchRoleDemo}
              className="min-h-[46px] px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Switch Role (Demo):{' '}
                {user.role === 'indigene' ? 'Traveler' : 'Indigene'}
              </span>
            </button>
          </div>

          {user.isGuest && (
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                You are browsing in Guest Traveler mode. Create a free local profile to keep your
                phone/email linked or contribute neighborhood photos.
              </p>
              <button
                type="button"
                onClick={logout}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
              >
                Sign Up / Log In
              </button>
            </div>
          )}
        </section>

        {/* Edit Profile & Role Switch/Upgrade Form */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Profile & Role Settings
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Switch between Traveler and Indigene Contributor anytime. Indigene profiles tag
            uploads with your city and neighborhood.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 px-4 py-3 text-sm font-medium text-[var(--accent-soft-text)]"
              >
                {formError}
              </div>
            )}

            {savedNotice && (
              <div
                role="status"
                className="rounded-2xl bg-[var(--success-bg)] px-4 py-3 text-sm font-medium text-[var(--success-text)] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{savedNotice}</span>
              </div>
            )}

            {/* Role Selector */}
            <div>
              <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                Active Antilost Role
              </span>
              <div
                role="radiogroup"
                aria-label="Switch or upgrade role"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={targetRole === 'traveler'}
                  onClick={() => setTargetRole('traveler')}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    targetRole === 'traveler'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Compass
                    className={`w-5 h-5 shrink-0 ${
                      targetRole === 'traveler'
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Traveler</p>
                    <p className="text-xs text-[var(--text-secondary)]">Home Dashboard</p>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={targetRole === 'indigene'}
                  onClick={() => setTargetRole('indigene')}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    targetRole === 'indigene'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Camera
                    className={`w-5 h-5 shrink-0 ${
                      targetRole === 'indigene'
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Indigene</p>
                    <p className="text-xs text-[var(--text-secondary)]">Contributor Hub</p>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                {targetRole === 'indigene' ? 'City / Town' : 'Current or Destination City'}
              </label>
              <select
                id="profile-city"
                value={TOWNS.some((t) => t.name === city) ? city : 'Ilorin'}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
              >
                {TOWNS.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.state} State)
                  </option>
                ))}
              </select>
            </div>

            {targetRole === 'indigene' && (
              <div>
                <label
                  htmlFor="profile-neighborhood"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Primary Neighborhood (used to tag your uploads)
                </label>
                <input
                  id="profile-neighborhood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="e.g., Tanke, Bodija, Owode Market"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
                {suggestedAreas.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestedAreas.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => setNeighborhood(area)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          neighborhood === area
                            ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {targetRole !== user.role
                  ? targetRole === 'indigene'
                    ? 'Save & Upgrade to Indigene Hub'
                    : 'Save & Switch to Traveler Home'
                  : 'Save Profile Changes'}
              </span>
            </button>
          </form>
        </section>
      </div>

      {/* Right Column: Sunlight Display Mode, Offline Storage Indicator, Logout */}
      <div className="lg:col-span-5 space-y-6">
        {/* Outdoor Sunlight & Dark Mode Toggle */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Display & Sunlight Readability
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Switch to High-Contrast under direct outdoor sun or Dark Mode for evening rides.
          </p>

          <div
            role="radiogroup"
            aria-label="Display contrast theme"
            className="mt-4 grid grid-cols-1 gap-2.5"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(opt.id)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <Icon
                      className={`w-5 h-5 shrink-0 ${
                        active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">{opt.label}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{opt.caption}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {active ? 'Active' : 'Use'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Offline Storage Indicator */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-[var(--accent-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Offline Storage</h2>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-[var(--text-primary)]">
              {formatKb(storageSummary.totalKb)} / {formatKb(storageSummary.budgetKb)}
            </span>
          </div>

          {/* Storage Usage Bar */}
          <div className="mt-3.5 h-2.5 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{width: `${Math.max(4, storageSummary.percentUsed)}%`}}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="font-mono tabular-nums">
              {storageSummary.savedRoutesCount} saved{' '}
              {storageSummary.savedRoutesCount === 1 ? 'route' : 'routes'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {storageSummary.packsCount} town {storageSummary.packsCount === 1 ? 'pack' : 'packs'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {storageSummary.landmarksCount} landmarks
            </span>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex flex-col gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={lowDataMode}
              onClick={onToggleLowData}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] flex items-center justify-between hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
            >
              <span>Low-Data Image Saver</span>
              <span className="text-xs font-mono text-[var(--accent-primary)]">
                {lowDataMode ? 'ON' : 'OFF'}
              </span>
            </button>

            {(storageSummary.packsCount > 0 || storageSummary.savedRoutesCount > 0) && (
              <button
                type="button"
                onClick={onClearOfflinePacks}
                className="w-full min-h-[46px] px-4 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear Offline Routes & Packs</span>
              </button>
            )}
          </div>
        </section>

        {/* Account & Session Actions */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-2.5">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Replay Onboarding Guide</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[48px] px-4 rounded-2xl border border-[var(--accent-primary)] text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{user.isGuest ? 'Exit Guest Session' : 'Log Out'}</span>
          </button>
        </section>
      </div>
    </div>
  );
};
