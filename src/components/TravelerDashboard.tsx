import React, {useMemo, useState} from 'react';
import {
  Bookmark,
  Check,
  ChevronRight,
  Compass,
  Download,
  Flag,
  HardDrive,
  MapPin,
  Mic,
  MicOff,
  MonitorSmartphone,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Smartphone,
  ThumbsUp,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  FareCondition,
  NavigationRoute,
  OFFLINE_PACKS,
  SAMPLE_VOICE_PROMPTS,
  TOWNS,
  TownId,
  TransportMode,
  formatFareRange,
  isModeUnavailable,
  mapCityToTownId,
} from '../data/antilostData';
import {useAuth} from '../context/AuthContext';
import {useAntilostStore} from '../hooks/useAntilostStore';
import {BrandMark} from './BrandMark';
import {OnlineStatusControl} from './OnlineStatusControl';
import {PWAInstallButton} from './PWAInstallButton';
import {ProfileSettings} from './ProfileSettings';
import {ResilientImage} from './ResilientImage';
import {RouteDetailView} from './RouteDetailView';
import {ShowDriverModal} from './ShowDriverModal';
import {VoiceNoteDrawer} from './VoiceNoteDrawer';

type TravelerTab = 'home' | 'saved' | 'voice' | 'profile';

const VEHICLE_CHIPS: {id: TransportMode; label: string}[] = [
  {id: 'keke', label: 'Keke'},
  {id: 'okada', label: 'Okada'},
  {id: 'bus', label: 'Bus / Cab'},
];

const CONDITION_CHIPS: {id: FareCondition; label: string}[] = [
  {id: 'normal', label: 'Normal'},
  {id: 'rush', label: 'Rush Hour'},
  {id: 'nightRain', label: 'Night / Rain'},
];

export const TravelerDashboard: React.FC = () => {
  const {
    user,
    isEffectiveOnline,
    simulatedOffline,
    toggleSimulatedOffline,
    resetOnboardingView,
  } = useAuth();
  const store = useAntilostStore();

  const [activeTab, setActiveTab] = useState<TravelerTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTown, setSelectedTown] = useState<TownId | 'all'>('all');
  const [vehicleMode, setVehicleMode] = useState<TransportMode>('keke');
  const [fareCondition, setFareCondition] = useState<FareCondition>('normal');
  const [showFilters, setShowFilters] = useState(false);

  // Selected Route Detail, Show Driver & Voice-Note AI Drawer state
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [showVoiceDrawer, setShowVoiceDrawer] = useState(false);
  const [driverModalState, setDriverModalState] = useState<{
    route: NavigationRoute;
    mode: TransportMode;
    condition: FareCondition;
  } | null>(null);

  // Community verification tracking per session
  const [accurateIds, setAccurateIds] = useState<string[]>([]);
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  // Inline Voice Note (VN) fallback state
  const [isListening, setIsListening] = useState(false);
  const [vnBanner, setVnBanner] = useState<{transcript: string; answer: string} | null>(null);
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceHistory, setVoiceHistory] = useState<
    {id: string; question: string; answer: string; source: string}[]
  >([
    {
      id: 'welcome-voice',
      question: SAMPLE_VOICE_PROMPTS[0].prompt,
      answer: SAMPLE_VOICE_PROMPTS[0].reply,
      source: 'Offline Ilorin Pack · English',
    },
  ]);

  const activeRoute = useMemo(
    () => store.routes.find((rt) => rt.id === activeRouteId) ?? null,
    [store.routes, activeRouteId],
  );

  const destinationTownId = user?.city ? mapCityToTownId(user.city) : 'ilorin';

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.routes.filter((rt) => {
      if (selectedTown !== 'all' && rt.townId !== selectedTown) return false;
      if (!q) return true;
      return (
        rt.routeTitle.toLowerCase().includes(q) ||
        rt.destinationLandmark.toLowerCase().includes(q) ||
        rt.origin.toLowerCase().includes(q) ||
        rt.dropOffCue.toLowerCase().includes(q) ||
        rt.townName.toLowerCase().includes(q) ||
        rt.stateName.toLowerCase().includes(q) ||
        rt.routeCategory.toLowerCase().includes(q)
      );
    });
  }, [store.routes, selectedTown, searchQuery]);

  const savedOfflineRoutes = useMemo(
    () => store.routes.filter((rt) => store.savedRouteIds.includes(rt.id)),
    [store.routes, store.savedRouteIds],
  );

  const resolveOfflineVoiceQuery = (
    rawQuery: string,
    langLabel = 'Offline Town Match',
    applySearchFilter = false,
  ) => {
    const query = rawQuery.trim();
    if (!query) return;
    const lower = query.toLowerCase();

    const preset = SAMPLE_VOICE_PROMPTS.find((item) => item.prompt.toLowerCase() === lower);
    if (preset) {
      if (applySearchFilter) {
        setSearchQuery(preset.searchTerm);
        setVnBanner({transcript: query, answer: preset.reply});
      }
      setVoiceHistory((prev) => [
        {
          id: `v-${Date.now()}`,
          question: query,
          answer: preset.reply,
          source: `Offline Route Pack · ${preset.lang}`,
        },
        ...prev,
      ]);
      setVoiceInput('');
      return;
    }

    const matchedRoute = store.routes.find(
      (rt) =>
        lower.includes(rt.townName.toLowerCase()) ||
        lower.includes(rt.origin.toLowerCase().split(' ')[0]) ||
        lower.includes(rt.destinationLandmark.toLowerCase().split(' ')[0]) ||
        rt.routeTitle.toLowerCase().includes(lower),
    );

    const activeVehicleLabel =
      VEHICLE_CHIPS.find((v) => v.id === vehicleMode)?.label ?? 'Keke';
    const activeCondLabel =
      CONDITION_CHIPS.find((c) => c.id === fareCondition)?.label ?? 'Normal';

    let answer: string;
    if (matchedRoute) {
      const range = formatFareRange(matchedRoute.fareRanges[vehicleMode][fareCondition]);
      answer = `${matchedRoute.routeTitle}: ${activeVehicleLabel} (${activeCondLabel}) is ${range}. Drop-off cue: ${matchedRoute.dropOffCue}`;
      if (applySearchFilter) {
        setSearchQuery(matchedRoute.townName);
        setVnBanner({transcript: query, answer});
      }
    } else {
      answer =
        'Offline packs cover Ilorin (Tanke, Unilorin), Offa (Owode Market), Ibadan (UI Gate, Bodija, Challenge), and Ogbomoso (Takie, Under-G). Mention a town or junction name for true fares and drop-off photos.';
      if (applySearchFilter) {
        setVnBanner({transcript: query, answer});
      }
    }

    setVoiceHistory((prev) => [
      {
        id: `v-${Date.now()}`,
        question: query,
        answer,
        source: langLabel,
      },
      ...prev,
    ]);
    setVoiceInput('');
  };

  const handleVoiceNoteMic = () => {
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => unknown})
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setShowVoiceDrawer(true);
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      recognition.lang = 'en-NG';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsListening(true);

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          resolveOfflineVoiceQuery(transcript, 'Voice Note · Offline Pack', false);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
      setShowVoiceDrawer(true);
    }
  };

  const handleMarkAccurate = (routeId: string) => {
    if (accurateIds.includes(routeId)) return;
    setAccurateIds((prev) => [...prev, routeId]);
    store.markRouteAccurate(routeId);
  };

  const handleFlagPrice = (routeId: string) => {
    if (flaggedIds.includes(routeId)) return;
    setFlaggedIds((prev) => [...prev, routeId]);
    store.flagRoutePriceChanged(routeId, vehicleMode, fareCondition);
  };

  const navItems: {
    id: TravelerTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {id: 'home', label: 'Routes', icon: MapPin},
    {id: 'saved', label: 'Offline Packs', icon: Bookmark},
    {id: 'voice', label: 'Voice AI', icon: Mic},
    {id: 'profile', label: 'Profile', icon: Settings},
  ];

  const activeVehicleLabel =
    VEHICLE_CHIPS.find((v) => v.id === vehicleMode)?.label ?? 'Keke';
  const activeConditionLabel =
    CONDITION_CHIPS.find((c) => c.id === fareCondition)?.label ?? 'Normal';

  const renderRouteCard = (route: NavigationRoute) => {
    const fareRange = route.fareRanges[vehicleMode][fareCondition];
    const isSaved = store.savedRouteIds.includes(route.id);
    const hasAccurate = accurateIds.includes(route.id);
    const hasFlagged = flaggedIds.includes(route.id);

    return (
      <article
        key={route.id}
        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden flex flex-col"
      >
        {/* Photo Thumbnail + Clickable Header to open Route Detail */}
        <button
          type="button"
          onClick={() => setActiveRouteId(route.id)}
          className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-primary)]"
        >
          <div className="relative aspect-[16/10] bg-[var(--bg-surface)] overflow-hidden">
            <ResilientImage
              src={route.thumbnailImage}
              alt={route.thumbnailAlt}
              sizeKb={route.thumbnailSizeKb}
              lowDataMode={store.lowDataMode}
              className="group-hover:scale-[1.02] transition-transform duration-300"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pt-10 pb-3 px-4 flex items-end justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                {route.routeTitle}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/85 shrink-0">
                {route.steps.length} visual steps · {route.thumbnailSizeKb} KB
              </span>
            </div>
          </div>
        </button>

        {/* Card Content */}
        <div className="p-5 flex-1 flex flex-col">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              <strong className="text-[var(--accent-primary)]">
                {route.townName}, {route.stateName}
              </strong>{' '}
              · {route.routeCategory}
            </span>
            <span>Last verified {route.lastVerified}</span>
          </div>

          {/* Exact Landmark Name + Dynamic Fare Range */}
          <div className="mt-2.5 flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveRouteId(route.id)}
              className="text-left flex-1 cursor-pointer group"
            >
              <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                {route.destinationLandmark}
              </h2>
            </button>

            <div className="text-right shrink-0">
              {isModeUnavailable(route, vehicleMode) ? (
                <>
                  <p className="text-sm font-bold text-[var(--text-secondary)] leading-none">
                    No {activeVehicleLabel}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[var(--accent-primary)]">
                    Okada {formatFareRange(route.fareRanges.okada[fareCondition])}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-mono tabular-nums text-lg font-extrabold text-[var(--accent-primary)] leading-none">
                    {formatFareRange(fareRange)}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                    {activeVehicleLabel} · {activeConditionLabel}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Drop-Off Cue Callout */}
          <div className="mt-3.5 rounded-2xl bg-[var(--bg-surface)] px-4 py-3">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Drop-Off Cue</p>
            <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)] leading-snug">
              {route.dropOffCue}
            </p>
          </div>

          {/* Quick Community Verification Buttons */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleMarkAccurate(route.id)}
              disabled={hasAccurate}
              className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                hasAccurate
                  ? 'bg-[var(--success-bg)] text-[var(--success-text)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                Still Accurate ({route.accurateCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFlagPrice(route.id)}
              disabled={hasFlagged}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                hasFlagged
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                  : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                Price Changed ({route.priceChangedCount})
              </span>
            </button>
          </div>

          {/* Primary Actions: Route Steps + One-Tap Show the Driver */}
          <div className="mt-auto pt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveRouteId(route.id)}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--btn-neutral-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Route Steps</span>
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() =>
                setDriverModalState({
                  route,
                  mode: vehicleMode,
                  condition: fareCondition,
                })
              }
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <MonitorSmartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Show Driver</span>
            </button>

            <button
              type="button"
              onClick={() => store.toggleSaveRouteOffline(route)}
              aria-label={isSaved ? 'Remove saved offline route' : 'Save route offline'}
              title={isSaved ? 'Saved offline' : 'Save route offline'}
              className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[var(--success-bg)] border-[var(--success-text)]/30 text-[var(--success-text)]'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isSaved ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 md:pb-8">
      {/* 3-Zone Top Bar Contract (56px) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveRouteId(null);
              setActiveTab('home');
            }}
            className="cursor-pointer text-left"
          >
            <BrandMark size="sm" />
          </button>

          <nav
            aria-label="Traveler navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id && !activeRoute;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveRouteId(null);
                    setActiveTab(item.id);
                  }}
                  className={`min-h-[44px] inline-flex items-center whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <OnlineStatusControl />
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => {
                setActiveRouteId(null);
                setActiveTab('profile');
              }}
              className="hidden sm:inline-flex items-center min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user?.isGuest ? 'Guest' : user?.fullName.split(' ')[0] || 'Profile'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* ROUTE DETAIL VIEW */}
        {activeRoute ? (
          <RouteDetailView
            route={activeRoute}
            activeMode={vehicleMode}
            activeCondition={fareCondition}
            lowDataMode={store.lowDataMode}
            isSavedOffline={store.savedRouteIds.includes(activeRoute.id)}
            hasMarkedAccurate={accurateIds.includes(activeRoute.id)}
            hasFlaggedPrice={flaggedIds.includes(activeRoute.id)}
            onBack={() => setActiveRouteId(null)}
            onToggleSaveOffline={() => store.toggleSaveRouteOffline(activeRoute)}
            onMarkAccurate={() => handleMarkAccurate(activeRoute.id)}
            onFlagPriceChanged={() => handleFlagPrice(activeRoute.id)}
            onOpenShowDriver={(mode, condition) =>
              setDriverModalState({route: activeRoute, mode, condition})
            }
          />
        ) : (
          <>
            {/* Context Line */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <Compass className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>
                    {user?.isGuest ? 'Guest Traveler' : user?.fullName || 'Traveler'}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span>City: {user?.city || 'Ilorin'}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {isEffectiveOnline ? (
                    <>
                      <Wifi className="w-3.5 h-3.5 text-[var(--success-text)]" aria-hidden="true" />
                      <span className="text-[var(--success-text)]">Online</span>
                    </>
                  ) : (
                    <>
                      <WifiOff
                        className="w-3.5 h-3.5 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span className="text-[var(--accent-primary)]">
                        {simulatedOffline ? 'Simulated Offline' : 'Offline Mode'}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {activeTab === 'home' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.lowDataMode}
                  onClick={() => store.setLowDataMode((prev) => !prev)}
                  className="min-h-[36px] px-3 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  Low-Data: {store.lowDataMode ? 'On' : 'Off'}
                </button>
              )}
            </div>

            {/* TAB 1: TRAVELER HOME — SEARCH + VN MIC + FILTERS + ROUTE FEED */}
            {activeTab === 'home' && (
              <div className="mt-4 space-y-5">
                {/* 1. Prominent Search Bar + Voice-Note (VN) Mic Button */}
                <section aria-label="Search routes and voice note">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                    Where are you heading today?
                  </h1>

                  <div className="mt-3.5 flex items-stretch gap-2.5">
                    <div className="relative flex-1">
                      <Search
                        className="w-5 h-5 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search gate, market, junction (e.g., Tanke, Bodija, Owode)..."
                        aria-label="Search routes, landmarks, or towns"
                        className="w-full min-h-[54px] pl-12 pr-11 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:outline-2 focus:outline-[var(--accent-primary)]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setVnBanner(null);
                          }}
                          aria-label="Clear search"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Prominent Voice-Note (VN) Mic Button -> Opens Voice-Note AI Drawer */}
                    <button
                      type="button"
                      onClick={() => setShowVoiceDrawer(true)}
                      aria-label="Open Voice-Note AI Assistant"
                      className="min-h-[54px] px-4 sm:px-5 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)] font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">VN Mic</span>
                    </button>
                  </div>

                  {/* Instant Voice-Note Result Banner */}
                  {vnBanner && (
                    <div className="mt-3 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/35 p-4 flex items-start justify-between gap-3">
                      <div className="text-sm">
                        <p className="text-xs font-semibold text-[var(--accent-soft-text)]">
                          Voice-Note Reply · “{vnBanner.transcript}”
                        </p>
                        <p className="mt-1 font-medium text-[var(--text-primary)] leading-relaxed">
                          {vnBanner.answer}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVnBanner(null)}
                        aria-label="Dismiss voice reply"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-black/5 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>

                {/* 2. Compact Unified Filters Bar + Collapsible Filter Panel */}
                <section aria-label="Route filters">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        aria-expanded={showFilters}
                        onClick={() => setShowFilters((prev) => !prev)}
                        className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          showFilters
                            ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                            : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Filters</span>
                        {(vehicleMode !== 'keke' ||
                          fareCondition !== 'normal' ||
                          selectedTown !== 'all') && (
                          <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--accent-primary)]">
                            •
                          </span>
                        )}
                      </button>

                      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">{activeVehicleLabel}</strong>
                        {' · '}
                        <strong className="text-[var(--text-primary)]">
                          {activeConditionLabel}
                        </strong>
                        {' · '}
                        <span>
                          {selectedTown === 'all'
                            ? 'All Kwara & Oyo'
                            : TOWNS.find((t) => t.id === selectedTown)?.name}
                        </span>
                      </p>
                    </div>

                    {(vehicleMode !== 'keke' ||
                      fareCondition !== 'normal' ||
                      selectedTown !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setVehicleMode('keke');
                          setFareCondition('normal');
                          setSelectedTown('all');
                        }}
                        className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>

                  {/* Unified Collapsible Filter Panel */}
                  {showFilters && (
                    <div className="mt-3 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                        <h2 className="text-sm font-bold text-[var(--text-primary)]">
                          Filter Routes & Live Street Fares
                        </h2>
                        <button
                          type="button"
                          onClick={() => setShowFilters(false)}
                          aria-label="Close filters"
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Transport Type */}
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                            Transport Type
                          </p>
                          <div
                            role="tablist"
                            aria-label="Vehicle filter"
                            className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-surface)]"
                          >
                            {VEHICLE_CHIPS.map((chip) => {
                              const active = vehicleMode === chip.id;
                              return (
                                <button
                                  key={chip.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() => setVehicleMode(chip.id)}
                                  className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {chip.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Time / Weather Condition */}
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                            Time / Weather Condition
                          </p>
                          <div
                            role="tablist"
                            aria-label="Fare condition"
                            className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-surface)]"
                          >
                            {CONDITION_CHIPS.map((cond) => {
                              const active = fareCondition === cond.id;
                              return (
                                <button
                                  key={cond.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() => setFareCondition(cond.id)}
                                  className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {cond.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* City / Town Filter */}
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          Town / City
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTown('all')}
                            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              selectedTown === 'all'
                                ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            All Kwara & Oyo ({store.routes.length})
                          </button>
                          {TOWNS.map((town) => {
                            const active = selectedTown === town.id;
                            const isDest = town.id === destinationTownId;
                            return (
                              <button
                                key={town.id}
                                type="button"
                                onClick={() => setSelectedTown(town.id)}
                                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {town.name}
                                {isDest ? ' · Your City' : ` (${town.state})`}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setVehicleMode('keke');
                            setFareCondition('normal');
                            setSelectedTown('all');
                          }}
                          className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          Reset Defaults
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowFilters(false)}
                          className="min-h-[44px] px-5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                        >
                          Show {filteredRoutes.length}{' '}
                          {filteredRoutes.length === 1 ? 'Route' : 'Routes'}
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* 3. Route & Landmark Feed */}
                <section aria-label="Verified routes and landmarks">
                  <div className="flex items-baseline justify-between gap-2 mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      Verified Routes & Drop-Off Guides
                    </h2>
                    <span className="font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                      {filteredRoutes.length}{' '}
                      {filteredRoutes.length === 1 ? 'route' : 'routes'}
                    </span>
                  </div>

                  {filteredRoutes.length === 0 ? (
                    <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center">
                      <p className="text-base font-bold text-[var(--text-primary)]">
                        No routes match “{searchQuery}”
                      </p>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        Try searching Tanke, Unilorin, UI Gate, Bodija, Challenge, Owode, or
                        Under-G.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedTown('all');
                        }}
                        className="mt-4 min-h-[44px] px-5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {filteredRoutes.map(renderRouteCard)}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: SAVED OFFLINE PACKS & STORAGE MANAGER */}
            {activeTab === 'saved' && (
              <div className="mt-4 space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                      Saved Offline Packs
                    </h1>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Manage downloaded Kwara & Oyo routes, landmark photos, and offline voice Q&A
                      packs on this device.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={simulatedOffline}
                    onClick={toggleSimulatedOffline}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      simulatedOffline
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                        : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {simulatedOffline ? 'Simulated Offline: ON' : 'Simulate Offline Mode'}
                    </span>
                  </button>
                </div>

                {/* Estimated Storage Summary Card */}
                <section
                  aria-label="Offline storage estimate"
                  className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        <HardDrive className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-secondary)]">
                          Estimated Offline Storage Used
                        </p>
                        <p className="font-mono tabular-nums text-xl font-bold text-[var(--text-primary)]">
                          {store.storageSummary.totalKb >= 1024
                            ? `${(store.storageSummary.totalKb / 1024).toFixed(2)} MB`
                            : `${store.storageSummary.totalKb} KB`}{' '}
                          <span className="text-xs font-normal text-[var(--text-secondary)]">
                            of {(store.storageSummary.budgetKb / 1024).toFixed(0)} MB low-data
                            budget
                          </span>
                        </p>
                      </div>
                    </div>

                    {(savedOfflineRoutes.length > 0 || store.savedPacks.length > 0) && (
                      <button
                        type="button"
                        onClick={store.clearOfflinePacks}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear Town Packs</span>
                      </button>
                    )}
                  </div>

                  <div className="mt-4 h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                      style={{width: `${Math.max(4, store.storageSummary.percentUsed)}%`}}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono tabular-nums">
                      {savedOfflineRoutes.length} saved{' '}
                      {savedOfflineRoutes.length === 1 ? 'route' : 'routes'} ·{' '}
                      {store.savedPacks.length} town{' '}
                      {store.savedPacks.length === 1 ? 'pack' : 'packs'}
                    </span>
                    <span>Routes, fares, photos & keyword VN Q&A work at 0 KB/s</span>
                  </div>
                </section>

                {/* Downloaded Individual Routes Manager */}
                <section>
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      Downloaded Routes ({savedOfflineRoutes.length})
                    </h2>
                    <span className="text-xs text-[var(--text-secondary)]">
                      Tap Delete to free device storage
                    </span>
                  </div>

                  {savedOfflineRoutes.length === 0 ? (
                    <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 text-sm text-[var(--text-secondary)]">
                      No individual routes saved yet. Open any route from the feed and tap{' '}
                      <strong className="text-[var(--text-primary)]">Save Route Offline</strong> to
                      cache its step photos and fares here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {savedOfflineRoutes.map((route) => {
                        const totalRouteKb =
                          route.thumbnailSizeKb +
                          route.steps.reduce((sum, s) => sum + s.imageSizeKb, 0);
                        const fareText = formatFareRange(
                          route.fareRanges[vehicleMode][fareCondition],
                        );

                        return (
                          <article
                            key={route.id}
                            className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row gap-4"
                          >
                            <div className="w-full sm:w-40 aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--bg-surface)] shrink-0">
                              <ResilientImage
                                src={route.thumbnailImage}
                                alt={route.thumbnailAlt}
                                sizeKb={route.thumbnailSizeKb}
                                lowDataMode={store.lowDataMode}
                              />
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                                  <span className="font-semibold text-[var(--accent-primary)]">
                                    {route.townName}, {route.stateName} · {route.routeTitle}
                                  </span>
                                  <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                                    ~{totalRouteKb} KB cached
                                  </span>
                                </div>

                                <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text-primary)]">
                                  {route.destinationLandmark}
                                </h3>
                                <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2">
                                  {route.dropOffCue}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                                <span className="font-mono tabular-nums text-sm font-bold text-[var(--accent-primary)]">
                                  {fareText}{' '}
                                  <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                                    ({activeVehicleLabel})
                                  </span>
                                </span>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setActiveRouteId(route.id)}
                                    className="min-h-[40px] px-3 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold cursor-pointer"
                                  >
                                    Open Steps
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDriverModalState({
                                        route,
                                        mode: vehicleMode,
                                        condition: fareCondition,
                                      })
                                    }
                                    className="min-h-[40px] px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] text-xs font-semibold cursor-pointer"
                                  >
                                    Show Driver
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => store.toggleSaveRouteOffline(route)}
                                    aria-label={`Delete ${route.routeTitle} from offline storage`}
                                    className="min-h-[40px] px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/40 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Downloadable Town Packs */}
                <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    Downloadable Town Packs
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Download a full Kwara or Oyo corridor pack once before your trip.
                  </p>

                  <div className="mt-4 divide-y divide-[var(--border-subtle)]">
                    {OFFLINE_PACKS.map((pack) => {
                      const isSaved = store.savedPacks.includes(pack.id);
                      return (
                        <div
                          key={pack.id}
                          className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {pack.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {pack.stateName} · {pack.landmarksCount} landmarks ·{' '}
                              {pack.routesCount} routes ·{' '}
                              <span className="font-mono tabular-nums">{pack.sizeMb}</span>
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {pack.languages}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => store.toggleOfflinePack(pack.id)}
                            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              isSaved
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:text-[var(--accent-primary)]'
                                : 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] hover:bg-[var(--btn-neutral-hover)]'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Save {pack.sizeMb}</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* PWA Manifest & Service Worker Install Note */}
                <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3 max-w-2xl">
                      <div className="w-10 h-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[var(--text-primary)]">
                          Install Antilost on Android & iOS Home Screens
                        </h2>
                        <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                          Antilost ships with a Web App Manifest (standalone display, maskable
                          icons) and an active Workbox Service Worker that caches the app shell,
                          local fare tables, and landmark photos for offline street use.
                        </p>
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--text-secondary)]">
                          <div className="rounded-2xl bg-[var(--bg-card)] px-3.5 py-2.5">
                            <strong className="text-[var(--text-primary)]">Android (Chrome):</strong>{' '}
                            Tap <span className="font-semibold">Install App</span> or menu →{' '}
                            <span className="font-semibold">Add to Home screen</span>.
                          </div>
                          <div className="rounded-2xl bg-[var(--bg-card)] px-3.5 py-2.5">
                            <strong className="text-[var(--text-primary)]">iPhone (Safari):</strong>{' '}
                            Tap the <span className="font-semibold">Share</span> icon →{' '}
                            <span className="font-semibold">Add to Home Screen</span>.
                          </div>
                        </div>
                      </div>
                    </div>

                    <PWAInstallButton />
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: MULTILINGUAL VOICE AI ASSISTANT */}
            {activeTab === 'voice' && (
              <section className="mt-4 max-w-3xl">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                      Voice-Note AI Assistant
                    </h1>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Ask about Kwara & Oyo junctions or transport fares in English, Yoruba, or
                      Pidgin — uses Gemini AI online and local packs offline.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowVoiceDrawer(true)}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Open Voice-Note Drawer</span>
                  </button>
                </div>

                <div className="mt-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleVoiceNoteMic}
                      className={`min-h-[52px] px-5 rounded-2xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isListening
                          ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                          : 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-4 h-4" aria-hidden="true" />
                          <span>Listening... Tap to stop</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" aria-hidden="true" />
                          <span>Quick Offline Voice</span>
                        </>
                      )}
                    </button>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        resolveOfflineVoiceQuery(voiceInput);
                      }}
                      className="flex-1 flex gap-2"
                    >
                      <input
                        type="text"
                        value={voiceInput}
                        onChange={(e) => setVoiceInput(e.target.value)}
                        placeholder="Ask about Tanke, UI Gate, Bodija, Owode..."
                        aria-label="Type a route question"
                        className="flex-1 min-h-[52px] px-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                      />
                      <button
                        type="submit"
                        aria-label="Send route question"
                        className="min-h-[52px] min-w-[52px] rounded-2xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] flex items-center justify-center hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </form>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {SAMPLE_VOICE_PROMPTS.map((item) => (
                      <button
                        key={item.lang}
                        type="button"
                        onClick={() =>
                          resolveOfflineVoiceQuery(item.prompt, `Offline Pack · ${item.lang}`)
                        }
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                      >
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {item.lang}:
                        </span>{' '}
                        {item.prompt}
                      </button>
                    ))}
                  </div>

                  <div className="mt-6 space-y-4">
                    {voiceHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4"
                      >
                        <p className="text-xs text-[var(--text-secondary)]">{entry.source}</p>
                        <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                          “{entry.question}”
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {entry.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* TAB 4: PROFILE & SETTINGS */}
            {activeTab === 'profile' && (
              <div className="mt-4">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                  Profile & Display Settings
                </h1>
                <ProfileSettings
                  lowDataMode={store.lowDataMode}
                  onToggleLowData={() => store.setLowDataMode((prev) => !prev)}
                  storageSummary={store.storageSummary}
                  onClearOfflinePacks={store.clearOfflinePacks}
                  onReplayOnboarding={resetOnboardingView}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (64px) */}
      <nav
        aria-label="Traveler mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && !activeRoute;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveRouteId(null);
                  setActiveTab(item.id);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Voice-Note AI Mic Button (Accessible on all Traveler screens) */}
      <button
        type="button"
        onClick={() => setShowVoiceDrawer(true)}
        aria-label="Ask Voice-Note AI Assistant"
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 min-h-[56px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-lg hover:bg-[var(--accent-primary-hover)] active:scale-[0.96] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="text-xs font-bold tracking-tight whitespace-nowrap">Ask VN</span>
      </button>

      {/* Voice-Note AI Modal / Drawer */}
      {showVoiceDrawer && (
        <VoiceNoteDrawer
          routes={store.routes}
          preferredCity={user?.city || 'Ilorin'}
          isEffectiveOnline={isEffectiveOnline}
          lowDataMode={store.lowDataMode}
          onClose={() => setShowVoiceDrawer(false)}
          onOpenRouteDetail={(routeId) => {
            setActiveTab('home');
            setActiveRouteId(routeId);
          }}
          onOpenShowDriver={(route, mode, condition) =>
            setDriverModalState({route, mode, condition})
          }
        />
      )}

      {/* One-Tap Full-Screen "Show the Driver / Rider" Modal */}
      {driverModalState && (
        <ShowDriverModal
          route={driverModalState.route}
          initialMode={driverModalState.mode}
          initialCondition={driverModalState.condition}
          onClose={() => setDriverModalState(null)}
        />
      )}
    </div>
  );
};
