import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  Flag,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  FareCondition,
  FareRange,
  NavigationRoute,
  PriceFlagItem,
  TransportMode,
  formatFareRange,
} from '../data/antilostData';
import {ResilientImage} from './ResilientImage';

interface QuickVerifyDeckProps {
  routes: NavigationRoute[];
  pendingFlags: PriceFlagItem[];
  focusRouteId?: string | null;
  lowDataMode: boolean;
  onConfirmAccurate: (routeId: string, flagId?: string) => void;
  onUpdateFare: (
    routeId: string,
    vehicle: TransportMode,
    updatedConditions: Record<FareCondition, FareRange>,
    flagId?: string,
  ) => void;
}

const VEHICLE_MODES: {id: TransportMode; label: string}[] = [
  {id: 'keke', label: 'Keke'},
  {id: 'okada', label: 'Okada'},
  {id: 'bus', label: 'Bus / Cab'},
];

const CONDITION_ROWS: {id: FareCondition; label: string}[] = [
  {id: 'normal', label: 'Normal'},
  {id: 'rush', label: 'Rush Hour'},
  {id: 'nightRain', label: 'Night / Rain'},
];

export const QuickVerifyDeck: React.FC<QuickVerifyDeckProps> = ({
  routes,
  pendingFlags,
  focusRouteId,
  lowDataMode,
  onConfirmAccurate,
  onUpdateFare,
}) => {
  // Prioritize flagged routes first, or focusRouteId if launched from a specific flag
  const orderedRoutes = React.useMemo(() => {
    const flaggedIds = new Set(pendingFlags.map((f) => f.routeId));
    return [...routes].sort((a, b) => {
      if (focusRouteId) {
        if (a.id === focusRouteId) return -1;
        if (b.id === focusRouteId) return 1;
      }
      const aFlag = flaggedIds.has(a.id) ? 1 : 0;
      const bFlag = flaggedIds.has(b.id) ? 1 : 0;
      return bFlag - aFlag;
    });
  }, [routes, pendingFlags, focusRouteId]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedVehicle, setSelectedVehicle] = useState<TransportMode>('keke');
  const [adjusting, setAdjusting] = useState(false);
  const [draftRanges, setDraftRanges] = useState<Record<FareCondition, FareRange> | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startXRef = useRef<number | null>(null);

  useEffect(() => {
    if (focusRouteId) {
      setCurrentIndex(0);
      const matchingFlag = pendingFlags.find((f) => f.routeId === focusRouteId);
      if (matchingFlag) {
        setSelectedVehicle(matchingFlag.vehicle);
      }
      setAdjusting(false);
    }
  }, [focusRouteId, pendingFlags]);

  const currentRoute = orderedRoutes[currentIndex];
  const activeFlag = currentRoute
    ? pendingFlags.find((f) => f.routeId === currentRoute.id)
    : undefined;

  const openAdjustMode = () => {
    if (!currentRoute) return;
    const current = currentRoute.fareRanges[selectedVehicle];
    setDraftRanges({
      normal: {...current.normal},
      rush: {...current.rush},
      nightRain: {...current.nightRain},
    });
    setAdjusting(true);
  };

  const nudgeRange = (cond: FareCondition, delta: number) => {
    setDraftRanges((prev) => {
      if (!prev) return prev;
      const nextMin = Math.max(50, prev[cond].min + delta);
      const nextMax = Math.max(nextMin, prev[cond].max + delta);
      return {
        ...prev,
        [cond]: {min: nextMin, max: nextMax},
      };
    });
  };

  const handleConfirmTap = () => {
    if (!currentRoute) return;
    onConfirmAccurate(currentRoute.id, activeFlag?.id);
    setSessionCount((c) => c + 1);
    setAdjusting(false);
    setCurrentIndex((i) => i + 1);
  };

  const handleSaveUpdateTap = () => {
    if (!currentRoute || !draftRanges) return;
    onUpdateFare(currentRoute.id, selectedVehicle, draftRanges, activeFlag?.id);
    setSessionCount((c) => c + 1);
    setAdjusting(false);
    setDraftRanges(null);
    setCurrentIndex((i) => i + 1);
  };

  const handleSkip = () => {
    setAdjusting(false);
    setCurrentIndex((i) => i + 1);
  };

  // Swipe right to confirm accurate, swipe left to adjust fare
  const onPointerStart = (x: number) => {
    if (adjusting) return;
    startXRef.current = x;
    setDragging(true);
  };

  const onPointerMove = (x: number) => {
    if (startXRef.current === null || adjusting) return;
    setDragX(x - startXRef.current);
  };

  const onPointerEnd = () => {
    if (startXRef.current === null) return;
    if (dragX > 90) {
      handleConfirmTap();
    } else if (dragX < -90) {
      openAdjustMode();
    }
    startXRef.current = null;
    setDragX(0);
    setDragging(false);
  };

  if (!currentRoute) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center">
        <CheckCircle2
          className="w-10 h-10 text-[var(--success-text)] mx-auto"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-xl font-bold text-[var(--text-primary)]">
          All Caught Up!
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          You checked{' '}
          <strong className="font-mono tabular-nums text-[var(--text-primary)]">
            {sessionCount}
          </strong>{' '}
          Kwara & Oyo route fares in this session. Traveler feeds now reflect your latest street
          verifications.
        </p>
        <button
          type="button"
          onClick={() => {
            setCurrentIndex(0);
            setAdjusting(false);
          }}
          className="mt-5 min-h-[48px] px-5 rounded-2xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Review Deck Again</span>
        </button>
      </div>
    );
  }

  const displayedRanges = currentRoute.fareRanges[selectedVehicle];

  return (
    <div className="max-w-xl mx-auto">
      {/* Deck Counter & Swipe Hint */}
      <div className="flex items-center justify-between gap-2 mb-3 text-xs text-[var(--text-secondary)]">
        <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
          Card {currentIndex + 1} of {orderedRoutes.length}
        </span>
        <span>Swipe right to confirm · Swipe left to adjust</span>
      </div>

      {/* Swipeable Verification Card */}
      <div
        onTouchStart={(e) => onPointerStart(e.touches[0].clientX)}
        onTouchMove={(e) => onPointerMove(e.touches[0].clientX)}
        onTouchEnd={onPointerEnd}
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input')) return;
          onPointerStart(e.clientX);
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          onPointerMove(e.clientX);
        }}
        onMouseUp={onPointerEnd}
        onMouseLeave={() => {
          if (dragging) onPointerEnd();
        }}
        style={{
          transform: `translate3d(${dragX}px, 0, 0) rotate(${dragX * 0.025}deg)`,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden shadow-sm select-none touch-pan-y"
      >
        {/* Optional Traveler Price-Changed Flag Banner */}
        {activeFlag && (
          <div className="bg-[var(--accent-soft)] border-b border-[var(--accent-primary)]/30 px-5 py-3 flex items-start gap-2.5">
            <Flag
              className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-bold text-[var(--accent-soft-text)]">
                Community Price Flag · {activeFlag.reportedAt}
              </p>
              <p className="mt-0.5 text-[var(--text-primary)] leading-snug">
                {activeFlag.note}
              </p>
            </div>
          </div>
        )}

        {/* Compact Landmark Thumbnail */}
        <div className="relative aspect-[16/9] bg-[var(--bg-surface)]">
          <ResilientImage
            src={currentRoute.thumbnailImage}
            alt={currentRoute.thumbnailAlt}
            sizeKb={currentRoute.thumbnailSizeKb}
            lowDataMode={lowDataMode}
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pt-10 pb-3 px-5">
            <p className="text-xs text-white/80">
              {currentRoute.townName}, {currentRoute.stateName} · Verified{' '}
              {currentRoute.lastVerified}
            </p>
            <h2 className="mt-0.5 text-lg sm:text-xl font-bold text-white">
              {currentRoute.routeTitle}
            </h2>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Vehicle Selector */}
          <div
            role="tablist"
            aria-label="Vehicle mode to verify"
            className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-surface)]"
          >
            {VEHICLE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selectedVehicle === m.id}
                onClick={() => {
                  setSelectedVehicle(m.id);
                  if (adjusting) {
                    const next = currentRoute.fareRanges[m.id];
                    setDraftRanges({
                      normal: {...next.normal},
                      rush: {...next.rush},
                      nightRain: {...next.nightRain},
                    });
                  }
                }}
                className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  selectedVehicle === m.id
                    ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Fast View vs 2-Tap Quick Adjust */}
          {!adjusting ? (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                {CONDITION_ROWS.map((cond) => (
                  <div
                    key={cond.id}
                    className="rounded-2xl bg-[var(--bg-surface)] p-3 text-center"
                  >
                    <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {cond.label}
                    </p>
                    <p className="mt-1 font-mono tabular-nums text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {formatFareRange(displayedRanges[cond.id])}
                    </p>
                  </div>
                ))}
              </div>

              {/* 2 Primary Fast Actions */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={openAdjustMode}
                  className="min-h-[52px] px-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--bg-surface)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Update Fare</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmTap}
                  className="min-h-[52px] px-4 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Still Accurate</span>
                </button>
              </div>
            </>
          ) : (
            draftRanges && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[var(--accent-primary)]">
                  Tap +/- ₦50 to quickly update street fares, then tap Save
                </p>
                {CONDITION_ROWS.map((cond) => (
                  <div
                    key={cond.id}
                    className="rounded-2xl bg-[var(--bg-surface)] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {cond.label}
                      </p>
                      <p className="font-mono tabular-nums text-sm font-bold text-[var(--accent-primary)]">
                        {formatFareRange(draftRanges[cond.id])}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => nudgeRange(cond.id, -50)}
                        aria-label={`Decrease ${cond.label} fare by 50 Naira`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeRange(cond.id, 50)}
                        aria-label={`Increase ${cond.label} fare by 50 Naira`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setAdjusting(false)}
                    className="min-h-[48px] px-4 rounded-2xl bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveUpdateTap}
                    className="min-h-[48px] px-4 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Save & Verify</span>
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Quiet Skip Control */}
      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={handleSkip}
          className="min-h-[44px] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          Skip this route for now
        </button>
      </div>
    </div>
  );
};
