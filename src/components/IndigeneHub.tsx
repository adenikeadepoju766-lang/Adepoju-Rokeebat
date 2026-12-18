import React, {useMemo, useState} from 'react';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  Flag,
  Layers,
  LayoutDashboard,
  MapPin,
  Pencil,
  Plus,
  Settings,
  ThumbsUp,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  FareCondition,
  FareRange,
  LandmarkGuide,
  NavigationRoute,
  TOWNS,
  TownId,
  TransportMode,
  formatFareRange,
  mapCityToTownId,
} from '../data/antilostData';
import {useAuth} from '../context/AuthContext';
import {useAntilostStore} from '../hooks/useAntilostStore';
import {BrandMark} from './BrandMark';
import {OnlineStatusControl} from './OnlineStatusControl';
import {PWAInstallButton} from './PWAInstallButton';
import {ProfileSettings} from './ProfileSettings';
import {QuickVerifyDeck} from './QuickVerifyDeck';
import {ResilientImage} from './ResilientImage';
import {SnapUploadLandmarkForm} from './SnapUploadLandmarkForm';

type IndigeneTab = 'dashboard' | 'add' | 'verify' | 'profile';

const CONDITION_LABEL: Record<FareCondition, string> = {
  normal: 'Normal',
  rush: 'Rush Hour',
  nightRain: 'Night / Rain',
};

const VEHICLE_LABEL: Record<TransportMode, string> = {
  keke: 'Keke',
  okada: 'Okada',
  bus: 'Bus / Cab',
};

export const IndigeneHub: React.FC = () => {
  const {user, resetOnboardingView} = useAuth();
  const store = useAntilostStore();

  const homeTownId: TownId = useMemo(
    () => (user?.city ? mapCityToTownId(user.city) : 'ilorin'),
    [user?.city],
  );

  const [activeTab, setActiveTab] = useState<IndigeneTab>('dashboard');
  const [verifySubView, setVerifySubView] = useState<'flags' | 'deck'>('flags');
  const [townFilter, setTownFilter] = useState<TownId | 'all'>('all');
  const [focusVerifyRouteId, setFocusVerifyRouteId] = useState<string | null>(null);
  const [editingRoute, setEditingRoute] = useState<NavigationRoute | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const locationLabel = user
    ? user.neighborhood
      ? `${user.neighborhood}, ${user.city}`
      : user.city
    : 'Ilorin, Kwara';

  const visibleFlags = useMemo(() => {
    if (townFilter === 'all') return store.pendingFlags;
    return store.pendingFlags.filter((f) => f.townId === townFilter);
  }, [store.pendingFlags, townFilter]);

  // All landmarks/routes uploaded by indigenes (shown in Recent Uploads with edit & delete)
  const recentUploads = useMemo(() => {
    return store.routes.filter(
      (r) => r.id.startsWith('rt-user-') || (user?.id && r.contributedByUserId === user.id),
    );
  }, [store.routes, user?.id]);

  const placesAddedCount = Math.max(
    recentUploads.length,
    store.contributorMetrics.photosUploaded,
  );

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    globalThis.setTimeout(() => setStatusBanner(null), 5000);
  };

  const openAddPlace = () => {
    setEditingRoute(null);
    setActiveTab('add');
  };

  const handleEditUpload = (route: NavigationRoute) => {
    setEditingRoute(route);
    setActiveTab('add');
  };

  const handlePublishContribution = (newRoute: NavigationRoute, landmark: LandmarkGuide) => {
    store.addRouteContribution(newRoute, landmark);
    setEditingRoute(null);
    setActiveTab('dashboard');
    showToast(
      `Published "${newRoute.destinationLandmark}" (${newRoute.routeTitle}). Switch to Traveler to see it live in the feed.`,
    );
  };

  const handleUpdateContribution = (updatedRoute: NavigationRoute, landmark: LandmarkGuide) => {
    store.updateRouteContribution(updatedRoute, landmark);
    setEditingRoute(null);
    setActiveTab('dashboard');
    showToast(`Saved updates to "${updatedRoute.destinationLandmark}".`);
  };

  const handleDeleteUpload = (route: NavigationRoute) => {
    store.deleteRouteContribution(route.id);
    setPendingDeleteId(null);
    showToast(`Deleted "${route.destinationLandmark}" from your uploads and the Traveler feed.`);
  };

  const handleConfirmAccurate = (routeId: string, flagId?: string) => {
    store.verifyOrUpdateRouteFare(routeId, undefined, undefined, flagId);
    showToast('Street fare confirmed accurate for travelers.');
  };

  const handleUpdateFare = (
    routeId: string,
    vehicle: TransportMode,
    updatedConditions: Record<FareCondition, FareRange>,
    flagId?: string,
  ) => {
    store.verifyOrUpdateRouteFare(routeId, vehicle, updatedConditions, flagId);
    showToast(`Updated ${VEHICLE_LABEL[vehicle]} street fares and cleared community flag.`);
  };

  const navItems: {
    id: IndigeneTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
    {id: 'add', label: 'Add Place', icon: Camera},
    {id: 'verify', label: 'Verify Fares', icon: Layers},
    {id: 'profile', label: 'Profile', icon: Settings},
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 md:pb-10">
      {/* Top Navigation Bar (56px) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              setEditingRoute(null);
              setActiveTab('dashboard');
            }}
            className="cursor-pointer text-left shrink-0"
          >
            <BrandMark size="sm" />
          </button>

          <nav
            aria-label="Indigene Contributor Hub navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFocusVerifyRouteId(null);
                    if (item.id !== 'add') setEditingRoute(null);
                    setActiveTab(item.id);
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'verify' && store.pendingFlags.length > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--accent-primary)]">
                      ({store.pendingFlags.length})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <OnlineStatusControl />
            <PWAInstallButton compact />
          </div>
        </div>
      </header>

      {/* Main Indigene Contributor Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Indigene Welcome Header */}
        <section className="pb-5 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold whitespace-nowrap">
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Indigene Contributor</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span>{locationLabel}</span>
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{store.badgeInfo.title}</span>
            </span>
          </div>

          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {activeTab === 'dashboard' && `Welcome, ${user?.fullName || 'Contributor'}`}
            {activeTab === 'add' &&
              (editingRoute
                ? `Edit Landmark: ${editingRoute.destinationLandmark}`
                : 'Add Place & Landmark Photo')}
            {activeTab === 'verify' && 'Verify Community Street Fares'}
            {activeTab === 'profile' && 'Contributor Profile & Settings'}
          </h1>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {activeTab === 'dashboard' &&
              'Snap real landmarks, write clear drop-off cues, and keep Kwara & Oyo transport fares accurate for newcomers.'}
            {activeTab === 'add' &&
              'Capture a live photo or pick from your gallery, add the visual drop-off cue, and publish straight to the Traveler feed.'}
            {activeTab === 'verify' &&
              'Review community fare flags and confirm or adjust local Okada, Keke, and Bus prices in two taps.'}
            {activeTab === 'profile' &&
              'Update your neighborhood tag, display contrast, or flip to Traveler view to verify your live uploads.'}
          </p>
        </section>

        {statusBanner && (
          <div
            role="status"
            className="mt-5 rounded-2xl bg-[var(--success-bg)] px-4 py-3 text-sm font-medium text-[var(--success-text)] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* TAB 1: INDIGENE DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="mt-6 space-y-7">
            {/* Prominent Primary CTA Banner */}
            <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs font-semibold text-[var(--accent-primary)]">
                  Indigene Contributor Hub · {locationLabel}
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  Spot a key junction, gate, or motor park?
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                  Every photo, drop-off cue, and fare range you submit goes straight into the
                  Traveler feed and stays saved offline.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddPlace}
                className="w-full sm:w-auto min-h-[54px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Snap / Upload New Landmark</span>
              </button>
            </section>

            {/* Stats Overview Cards */}
            <section
              aria-label="Contributor statistics"
              className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Places Added
                  </p>
                  <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                    {placesAddedCount}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {recentUploads.length} posted on this device
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Camera className="w-6 h-6" aria-hidden="true" />
                </span>
              </div>

              <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Fares Verified
                  </p>
                  <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                    {store.contributorMetrics.faresVerified}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {store.pendingFlags.length} community flags waiting
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Wallet className="w-6 h-6" aria-hidden="true" />
                </span>
              </div>

              <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Helpful Votes
                  </p>
                  <p className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                    {store.contributorMetrics.helpfulVotes}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {store.badgeInfo.nextGoal}
                  </p>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <ThumbsUp className="w-6 h-6" aria-hidden="true" />
                </span>
              </div>
            </section>

            {/* Quick Link to Pending Community Price Flags */}
            {store.pendingFlags.length > 0 && (
              <section className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/30 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <Flag
                    className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {store.pendingFlags.length} traveler price{' '}
                      {store.pendingFlags.length === 1 ? 'report needs' : 'reports need'} local
                      confirmation
                    </p>
                    <p className="text-xs text-[var(--accent-soft-text)]">
                      Check if Keke, Okada, or Bus fares changed on routes in your town.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVerifySubView('flags');
                    setActiveTab('verify');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
                >
                  Review Flags
                </button>
              </section>
            )}

            {/* Recent Uploads List with Edit & Delete */}
            <section aria-label="Recent Uploads" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    Recent Uploads ({recentUploads.length})
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    Places you have uploaded appear live on the Traveler feed immediately.
                  </p>
                </div>

                {recentUploads.length > 0 && (
                  <button
                    type="button"
                    onClick={openAddPlace}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-surface-hover)] whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>Add Another</span>
                  </button>
                )}
              </div>

              {recentUploads.length === 0 ? (
                <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                    <Camera className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    No places uploaded yet
                  </h3>
                  <p className="mt-1.5 max-w-md mx-auto text-sm text-[var(--text-secondary)] leading-relaxed">
                    Tap the button below to snap a junction or gate in {user?.city || 'your town'},
                    add fair transport fares, and publish it for newcomers.
                  </p>
                  <button
                    type="button"
                    onClick={openAddPlace}
                    className="mt-5 min-h-[48px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Snap / Upload New Landmark</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {recentUploads.map((item) => {
                    const confirmingDelete = pendingDeleteId === item.id;
                    return (
                      <article
                        key={item.id}
                        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-[var(--bg-surface)]">
                          <ResilientImage
                            src={item.thumbnailImage}
                            alt={item.thumbnailAlt}
                            sizeKb={item.thumbnailSizeKb}
                            lowDataMode={store.lowDataMode}
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent pt-10 pb-3 px-4 flex items-end justify-between gap-2 text-xs text-white">
                            <span className="font-semibold truncate">{item.routeTitle}</span>
                            <span className="font-mono tabular-nums text-[var(--success-bg)] shrink-0">
                              Live in Traveler Feed
                            </span>
                          </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                              <span className="font-semibold text-[var(--accent-primary)]">
                                {item.townName}, {item.stateName} · {item.routeCategory}
                              </span>
                              <span>{item.lastVerified}</span>
                            </div>

                            <h3 className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                              {item.destinationLandmark}
                            </h3>
                            <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                              {item.dropOffCue}
                            </p>

                            <p className="mt-3 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                              Keke {formatFareRange(item.fareRanges.keke.normal)} · Okada{' '}
                              {formatFareRange(item.fareRanges.okada.normal)} · Bus{' '}
                              {formatFareRange(item.fareRanges.bus.normal)}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                            {confirmingDelete ? (
                              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--accent-primary)]">
                                  Remove this landmark from Traveler feed?
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(null)}
                                    className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUpload(item)}
                                    className="min-h-[40px] px-3 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-semibold text-[var(--success-text)]">
                                  {item.accurateCount} helpful{' '}
                                  {item.accurateCount === 1 ? 'vote' : 'votes'}
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditUpload(item)}
                                    className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(item.id)}
                                    className="min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: ADD PLACE (CAMERA & PHOTO UPLOAD FLOW) */}
        {activeTab === 'add' && user && (
          <div className="mt-6">
            <SnapUploadLandmarkForm
              key={editingRoute ? editingRoute.id : 'new-upload'}
              user={user}
              editingRoute={editingRoute}
              onPublish={handlePublishContribution}
              onUpdate={handleUpdateContribution}
              onCancelEdit={() => {
                setEditingRoute(null);
                setActiveTab('dashboard');
              }}
            />
          </div>
        )}

        {/* TAB 3: VERIFY FARES & COMMUNITY PRICE FLAGS */}
        {activeTab === 'verify' && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Verification tool mode"
                className="inline-grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--bg-surface)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={verifySubView === 'flags'}
                  onClick={() => setVerifySubView('flags')}
                  className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    verifySubView === 'flags'
                      ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Flagged Reports ({store.pendingFlags.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={verifySubView === 'deck'}
                  onClick={() => setVerifySubView('deck')}
                  className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    verifySubView === 'deck'
                      ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  2-Tap Quick Verify
                </button>
              </div>

              {verifySubView === 'flags' && (
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setTownFilter('all')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      townFilter === 'all'
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    All Towns
                  </button>
                  {TOWNS.map((town) => (
                    <button
                      key={town.id}
                      type="button"
                      onClick={() => setTownFilter(town.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        townFilter === town.id
                          ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {town.name}
                      {town.id === homeTownId ? ' · Home' : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {verifySubView === 'flags' ? (
              visibleFlags.length === 0 ? (
                <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                  <CheckCircle2
                    className="w-5 h-5 text-[var(--success-text)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    No pending price flags in this town. Switch to 2-Tap Quick Verify to audit
                    street fares proactively.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleFlags.map((flag) => {
                    const matchedRoute = store.routes.find((r) => r.id === flag.routeId);
                    const currentRange = matchedRoute
                      ? formatFareRange(matchedRoute.fareRanges[flag.vehicle][flag.condition])
                      : null;

                    return (
                      <article
                        key={flag.id}
                        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {flag.townName} · {VEHICLE_LABEL[flag.vehicle]} ·{' '}
                                {CONDITION_LABEL[flag.condition]}
                              </span>
                            </span>
                            <span>
                              {flag.reporterLabel} · {flag.reportedAt}
                            </span>
                          </div>

                          <h3 className="mt-2 text-base sm:text-lg font-bold text-[var(--text-primary)]">
                            {flag.routeTitle}
                          </h3>

                          <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                            “{flag.note}”
                          </p>

                          {currentRange && (
                            <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
                              Current listed fare:{' '}
                              <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                                {currentRange}
                              </strong>
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                          <button
                            type="button"
                            onClick={() => handleConfirmAccurate(flag.routeId, flag.id)}
                            className="min-h-[44px] px-3 rounded-xl bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Confirm Current</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFocusVerifyRouteId(flag.routeId);
                              setVerifySubView('deck');
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold hover:bg-[var(--btn-neutral-hover)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Adjust Fare</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            ) : (
              <QuickVerifyDeck
                routes={store.routes}
                pendingFlags={store.pendingFlags}
                focusRouteId={focusVerifyRouteId}
                lowDataMode={store.lowDataMode}
                onConfirmAccurate={handleConfirmAccurate}
                onUpdateFare={handleUpdateFare}
              />
            )}
          </div>
        )}

        {/* TAB 4: PROFILE & SETTINGS */}
        {activeTab === 'profile' && (
          <ProfileSettings
            lowDataMode={store.lowDataMode}
            onToggleLowData={() => store.setLowDataMode((prev) => !prev)}
            storageSummary={store.storageSummary}
            onClearOfflinePacks={store.clearOfflinePacks}
            onReplayOnboarding={resetOnboardingView}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Tabs: Dashboard, Add Place, Verify Fares, Profile */}
      <nav
        aria-label="Indigene mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFocusVerifyRouteId(null);
                  if (item.id !== 'add') setEditingRoute(null);
                  setActiveTab(item.id);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" aria-hidden="true" />
                <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
