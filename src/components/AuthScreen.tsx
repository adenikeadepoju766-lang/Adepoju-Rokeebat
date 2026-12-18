import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Compass,
  Eye,
  EyeOff,
  Mail,
  Phone,
} from 'lucide-react';
import {
  TOWNS,
  TOWN_NEIGHBORHOODS,
  UserRole,
  mapCityToTownId,
} from '../data/antilostData';
import {useAuth} from '../context/AuthContext';
import {BrandMark} from './BrandMark';
import {OnlineStatusControl} from './OnlineStatusControl';
import {PWAInstallButton} from './PWAInstallButton';
import {ResilientImage} from './ResilientImage';

interface AuthScreenProps {
  role: UserRole;
  hasActiveSession?: boolean;
  onChangeRole: () => void;
  onAuthSuccess: () => void;
  onReturnToApp?: () => void;
}

type AuthMode = 'signup' | 'login';
type ContactMethod = 'phone' | 'email';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  role,
  hasActiveSession = false,
  onChangeRole,
  onAuthSuccess,
  onReturnToApp,
}) => {
  const {signUp, signIn, continueAsGuest, continueAsDemoIndigene} = useAuth();

  const [mode, setMode] = useState<AuthMode>('signup');
  const [contactMethod, setContactMethod] = useState<ContactMethod>('phone');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Profile details
  const [fullName, setFullName] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('Ilorin');
  const [customCity, setCustomCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveCity = selectedCity === 'Other' ? customCity.trim() : selectedCity;

  const suggestedNeighborhoods = useMemo(() => {
    if (selectedCity === 'Other') return [];
    const townId = mapCityToTownId(selectedCity);
    return TOWN_NEIGHBORHOODS[townId] ?? [];
  }, [selectedCity]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'login') {
      const res = signIn(identifier, password, role);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Could not log in.');
        return;
      }
      onAuthSuccess();
      return;
    }

    const res = signUp({
      role,
      identifierType: contactMethod,
      identifier,
      password,
      fullName,
      city: effectiveCity,
      neighborhood: role === 'indigene' ? neighborhood : undefined,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not create your profile.');
      return;
    }
    onAuthSuccess();
  };

  const isIndigene = role === 'indigene';

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact Header */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onChangeRole}
              aria-label="Back to role selection"
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <BrandMark size="sm" />
          </div>

          <div className="flex items-center gap-2.5">
            <OnlineStatusControl />
            <PWAInstallButton compact />
            {hasActiveSession && onReturnToApp && (
              <button
                type="button"
                onClick={onReturnToApp}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] whitespace-nowrap cursor-pointer"
              >
                Back to App
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Desktop Editorial Role Context Column */}
          <div className="hidden lg:flex lg:col-span-5 flex-col gap-6 pt-2">
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Selected Role · {isIndigene ? 'Indigene / Local Contributor' : 'Traveler / Newcomer'}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15]">
                {isIndigene
                  ? 'Help newcomers navigate your town with confidence.'
                  : 'Move through Kwara & Oyo like a local.'}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {isIndigene
                  ? 'Your city and primary neighborhood automatically tag every junction photo and street fare you verify.'
                  : 'Save your destination city for instant landmark previews, fair transport prices, and offline voice help.'}
              </p>
            </div>

            <div className="relative rounded-3xl overflow-hidden border border-[var(--border-subtle)] aspect-[4/3] bg-[var(--bg-surface)]">
              <ResilientImage
                src={
                  isIndigene
                    ? '/src/assets/images/places/offa_owode_market.jpg'
                    : '/src/assets/images/places/ui_main_gate.jpg'
                }
                alt={
                  isIndigene
                    ? 'Owode Market in Offa, Kwara State'
                    : 'University of Ibadan main gate in Agbowo, Oyo State'
                }
                sizeKb={isIndigene ? 40 : 37}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent pt-12 pb-4 px-5">
                <p className="text-xs font-medium text-white/80">
                  {isIndigene ? 'Local Contributor Tagging' : 'Traveler Offline Companion'}
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {isIndigene
                    ? 'Verified uploads show your town & neighborhood'
                    : 'Zero-data town packs ready right after login'}
                </p>
              </div>
            </div>
          </div>

          {/* Auth Form Column */}
          <div className="lg:col-span-7 w-full max-w-lg mx-auto lg:max-w-none">
            {/* Preserved Role Strip */}
            <div className="mb-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  {isIndigene ? (
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Compass className="w-5 h-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-[var(--text-secondary)]">Signing up as</p>
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {isIndigene ? 'Indigene / Local Contributor' : 'Traveler / Newcomer'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onChangeRole}
                className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>

            {/* Auth Card */}
            <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-7">
              {/* Sign Up vs Log In Segmented Switch */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--bg-surface)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Log In
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 px-4 py-3 text-sm font-medium text-[var(--accent-soft-text)]"
                  >
                    {errorMsg}
                  </div>
                )}

                {mode === 'signup' && (
                  <>
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        {isIndigene ? 'Full Name' : 'Your Name'}
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isIndigene ? 'e.g., Sadiq Adeyemi' : 'e.g., Amina Bello'}
                        className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                      />
                    </div>

                    {/* City / Town */}
                    <div>
                      <label
                        htmlFor="auth-city"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        {isIndigene ? 'City / Town' : 'Current or Destination City'}
                      </label>
                      <select
                        id="auth-city"
                        value={selectedCity}
                        onChange={(e) => {
                          setSelectedCity(e.target.value);
                          setNeighborhood('');
                        }}
                        className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
                      >
                        {TOWNS.map((t) => (
                          <option key={t.id} value={t.name}>
                            {t.name} ({t.state} State)
                          </option>
                        ))}
                        <option value="Other">Other Town in Kwara / Oyo</option>
                      </select>

                      {selectedCity === 'Other' && (
                        <input
                          type="text"
                          required
                          value={customCity}
                          onChange={(e) => setCustomCity(e.target.value)}
                          placeholder="Enter town name (e.g., Oyo Town, Omu-Aran, Iseyin)"
                          aria-label="Custom city or town name"
                          className="mt-2.5 w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                        />
                      )}
                    </div>

                    {/* Primary Neighborhood (Indigene only) */}
                    {isIndigene && (
                      <div>
                        <label
                          htmlFor="auth-neighborhood"
                          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                        >
                          Primary Neighborhood (tags your uploads)
                        </label>
                        <input
                          id="auth-neighborhood"
                          type="text"
                          required
                          value={neighborhood}
                          onChange={(e) => setNeighborhood(e.target.value)}
                          placeholder="e.g., Tanke, Bodija, Owode Market, Under-G"
                          className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                        />
                        {suggestedNeighborhoods.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {suggestedNeighborhoods.map((area) => {
                              const picked = neighborhood === area;
                              return (
                                <button
                                  key={area}
                                  type="button"
                                  onClick={() => setNeighborhood(area)}
                                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                    picked
                                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {area}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Contact Method Selector */}
                    <div>
                      <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                        Sign up with
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setContactMethod('phone');
                            setIdentifier('');
                          }}
                          className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            contactMethod === 'phone'
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-soft-text)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Phone Number</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setContactMethod('email');
                            setIdentifier('');
                          }}
                          className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            contactMethod === 'email'
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-soft-text)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Email Address</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Phone or Email Field */}
                <div>
                  <label
                    htmlFor="auth-identifier"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    {mode === 'login'
                      ? 'Phone Number or Email'
                      : contactMethod === 'phone'
                        ? 'Phone Number'
                        : 'Email Address'}
                  </label>
                  <input
                    id="auth-identifier"
                    type={mode === 'signup' && contactMethod === 'email' ? 'email' : 'text'}
                    inputMode={mode === 'signup' && contactMethod === 'phone' ? 'tel' : 'email'}
                    required
                    autoComplete={
                      mode === 'signup' && contactMethod === 'phone' ? 'tel' : 'username'
                    }
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      mode === 'login'
                        ? '0803 456 7890 or name@example.com'
                        : contactMethod === 'phone'
                          ? '0803 456 7890'
                          : 'you@example.com'
                    }
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-h-[48px] pl-4 pr-12 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[52px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>
                    {mode === 'login'
                      ? 'Log In to Antilost'
                      : isIndigene
                        ? 'Create Indigene Profile'
                        : 'Create Traveler Profile'}
                  </span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </button>
              </form>

              {/* Low-Friction Role-Matched Quick Access */}
              <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
                {isIndigene ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        continueAsDemoIndigene(
                          effectiveCity || 'Ilorin',
                          neighborhood || undefined,
                        );
                        onAuthSuccess();
                      }}
                      className="w-full min-h-[48px] px-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      Quick Demo Indigene Access
                    </button>
                    <p className="mt-2 text-center text-xs text-[var(--text-secondary)]">
                      Jump straight into the Indigene Contributor Hub to snap landmarks & verify
                      street fares.
                    </p>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        continueAsGuest(effectiveCity || 'Ilorin');
                        onAuthSuccess();
                      }}
                      className="w-full min-h-[48px] px-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      Continue as Guest Traveler
                    </button>
                    <p className="mt-2 text-center text-xs text-[var(--text-secondary)]">
                      Instant offline browsing for landmarks, fares, and voice packs — no sign-in
                      needed.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
