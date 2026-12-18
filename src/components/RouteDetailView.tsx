import React, {useRef, useState} from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
  Flag,
  MonitorSmartphone,
  ShieldAlert,
  ThumbsUp,
  Clock,
  Compass,
  CloudRain,
} from 'lucide-react';
import {
  FareCondition,
  LocalPulseTip,
  NavigationRoute,
  TransportMode,
  formatFareRange,
  isModeUnavailable,
} from '../data/antilostData';
import {ResilientImage} from './ResilientImage';

interface RouteDetailViewProps {
  route: NavigationRoute;
  activeMode: TransportMode;
  activeCondition: FareCondition;
  lowDataMode: boolean;
  isSavedOffline: boolean;
  hasMarkedAccurate: boolean;
  hasFlaggedPrice: boolean;
  onBack: () => void;
  onToggleSaveOffline: () => void;
  onMarkAccurate: () => void;
  onFlagPriceChanged: () => void;
  onOpenShowDriver: (mode: TransportMode, condition: FareCondition) => void;
}

const VEHICLE_ROWS: {id: TransportMode; label: string}[] = [
  {id: 'keke', label: 'Keke (Tricycle)'},
  {id: 'okada', label: 'Okada (Bike)'},
  {id: 'bus', label: 'Bus / Micra Cab'},
];

const CONDITION_COLS: {id: FareCondition; label: string}[] = [
  {id: 'normal', label: 'Normal'},
  {id: 'rush', label: 'Rush Hour'},
  {id: 'nightRain', label: 'Night / Rain'},
];

function getPulseIcon(category: LocalPulseTip['category']) {
  switch (category) {
    case 'Safety':
      return ShieldAlert;
    case 'Morning Traffic':
      return Clock;
    case 'Rain & Night':
      return CloudRain;
    default:
      return Compass;
  }
}

export const RouteDetailView: React.FC<RouteDetailViewProps> = ({
  route,
  activeMode,
  activeCondition,
  lowDataMode,
  isSavedOffline,
  hasMarkedAccurate,
  hasFlaggedPrice,
  onBack,
  onToggleSaveOffline,
  onMarkAccurate,
  onFlagPriceChanged,
  onOpenShowDriver,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedCondition, setSelectedCondition] = useState<FareCondition>(activeCondition);
  const [selectedMode, setSelectedMode] = useState<TransportMode>(() =>
    isModeUnavailable(route, activeMode) ? 'okada' : activeMode,
  );
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const totalSteps = route.steps.length;
  const activeStep = route.steps[stepIdx] ?? route.steps[0];
  const totalRouteKb =
    route.thumbnailSizeKb + route.steps.reduce((acc, st) => acc + st.imageSizeKb, 0);

  const goStep = (next: number) => {
    setStepIdx(Math.max(0, Math.min(totalSteps - 1, next)));
  };

  const handleTouchStart = (x: number) => {
    touchStartX.current = x;
    setIsDragging(true);
  };

  const handleTouchMove = (x: number) => {
    if (touchStartX.current === null) return;
    setDragOffset(x - touchStartX.current);
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    if (dragOffset < -50 && stepIdx < totalSteps - 1) {
      setStepIdx((prev) => prev + 1);
    } else if (dragOffset > 50 && stepIdx > 0) {
      setStepIdx((prev) => prev - 1);
    }
    touchStartX.current = null;
    setDragOffset(0);
    setIsDragging(false);
  };

  return (
    <div className="pb-10">
      {/* Detail Sticky Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Back to Feed</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSaveOffline}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              isSavedOffline
                ? 'bg-[var(--success-bg)] text-[var(--success-text)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            {isSavedOffline ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Saved Offline ({totalRouteKb} KB)</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Save Route Offline ({totalRouteKb} KB)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenShowDriver(selectedMode, selectedCondition)}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <MonitorSmartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Show the Driver</span>
          </button>
        </div>
      </div>

      {/* Route Title & Summary */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--accent-primary)]">
            {route.townName}, {route.stateName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{route.routeCategory}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">~{route.durationMins} mins</span>
          <span aria-hidden="true">·</span>
          <span>Last verified {route.lastVerified}</span>
        </div>

        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {route.routeTitle}
        </h1>

        <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Drop-Off Cue:</strong> {route.dropOffCue}
        </p>
      </div>

      {/* 2-Column Layout on Desktop */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Step-by-Step Landmark Photo Carousel */}
        <section className="lg:col-span-7 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Visual Waypoints · Swipe or tap steps
              </p>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Step {activeStep.stepNumber} of {totalSteps}: {activeStep.label}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => goStep(stepIdx - 1)}
                disabled={stepIdx === 0}
                aria-label="Previous landmark step"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] disabled:opacity-35 hover:bg-[var(--bg-surface)] cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goStep(stepIdx + 1)}
                disabled={stepIdx === totalSteps - 1}
                aria-label="Next landmark step"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] disabled:opacity-35 hover:bg-[var(--bg-surface)] cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Swipeable Carousel Viewport */}
          <div
            className="overflow-hidden select-none touch-pan-y"
            onTouchStart={(e) => handleTouchStart(e.touches[0].clientX)}
            onTouchMove={(e) => handleTouchMove(e.touches[0].clientX)}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex will-change-transform"
              style={{
                transform: `translate3d(calc(-${stepIdx * 100}% + ${dragOffset}px), 0, 0)`,
                transition: isDragging
                  ? 'none'
                  : 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {route.steps.map((step) => (
                <div key={step.id} className="w-full shrink-0 px-5">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    <ResilientImage
                      src={step.image}
                      alt={step.imageAlt}
                      sizeKb={step.imageSizeKb}
                      lowDataMode={lowDataMode}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent pt-12 pb-3.5 px-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-white/85">
                        <span className="font-mono tabular-nums">
                          {step.minsFromStart === 0
                            ? 'Start · 0 min'
                            : `~${step.minsFromStart} mins in`}
                        </span>
                        <span className="font-mono tabular-nums">{step.imageSizeKb} KB</span>
                      </div>
                      <p className="mt-0.5 text-base font-bold text-white">{step.landmarkName}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Step Instructions */}
          <div className="p-5 space-y-3">
            <div className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-2">
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                <strong className="font-semibold">What to look for:</strong>{' '}
                {activeStep.whatToLookFor}
              </p>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                <strong className="font-semibold text-[var(--accent-primary)]">Action:</strong>{' '}
                {activeStep.actionCue}
              </p>
            </div>

            {/* Interactive Step Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {route.steps.map((step, i) => {
                const active = i === stepIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setStepIdx(i)}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="block font-mono tabular-nums text-[11px] font-semibold text-[var(--accent-primary)]">
                      0{step.stepNumber} · {step.label}
                    </span>
                    <span className="block text-xs font-semibold truncate mt-0.5">
                      {step.landmarkName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Fare Matrix + Indigene Local Pulse Tips + Community Verification */}
        <div className="lg:col-span-5 space-y-6">
          {/* Expected Fare Breakdown Table */}
          <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Expected Fare Breakdown
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">Tap row to select</span>
            </div>

            {isModeUnavailable(route, 'keke') && (
              <p className="mt-3 rounded-2xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-soft-text)]">
                Note: There is no Keke from {route.origin} to {route.destinationLandmark}.
              </p>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    <th className="py-2 pr-2 font-semibold">Vehicle</th>
                    {CONDITION_COLS.map((col) => (
                      <th key={col.id} className="py-2 px-1.5 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCondition(col.id)}
                          className={`whitespace-nowrap cursor-pointer ${
                            selectedCondition === col.id
                              ? 'text-[var(--accent-primary)] underline underline-offset-4'
                              : 'hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {col.label}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
                  {VEHICLE_ROWS.map((row) => {
                    const unavailable = isModeUnavailable(route, row.id);
                    const isRowSelected = !unavailable && selectedMode === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          if (!unavailable) setSelectedMode(row.id);
                        }}
                        className={`transition-colors ${
                          unavailable
                            ? 'opacity-70 cursor-default'
                            : isRowSelected
                              ? 'bg-[var(--accent-soft)]/50 cursor-pointer'
                              : 'hover:bg-[var(--bg-surface)]/50 cursor-pointer'
                        }`}
                      >
                        <td className="py-3 pr-2 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          <span>{row.label}</span>
                          {unavailable && (
                            <span className="block text-[11px] font-medium text-[var(--accent-primary)]">
                              No Keke on this route
                            </span>
                          )}
                        </td>
                        {CONDITION_COLS.map((col) => {
                          const cellSelected =
                            isRowSelected && selectedCondition === col.id;
                          return (
                            <td
                              key={col.id}
                              className={`py-3 px-1.5 text-right font-mono tabular-nums whitespace-nowrap ${
                                cellSelected
                                  ? 'font-bold text-[var(--accent-primary)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {unavailable
                                ? ''
                                : formatFareRange(route.fareRanges[row.id][col.id])}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => onOpenShowDriver(selectedMode, selectedCondition)}
              className="mt-4 w-full min-h-[48px] px-4 rounded-2xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
            >
              <MonitorSmartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Show Driver ({formatFareRange(route.fareRanges[selectedMode][selectedCondition])})
              </span>
            </button>
          </section>

          {/* Indigene Local Pulse Tips */}
          <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Indigene Local Pulse Tips
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              On-the-ground advice from locals who commute this corridor daily.
            </p>

            <div className="mt-4 divide-y divide-[var(--border-subtle)]">
              {route.localPulseTips.map((tip) => {
                const Icon = getPulseIcon(tip.category);
                return (
                  <div key={tip.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tip.category}</span>
                      <span className="text-[var(--text-secondary)] font-normal" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[var(--text-secondary)] font-normal">
                        {tip.author}, {tip.neighborhood}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                      {tip.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Community Verification Bar */}
          <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Did you take this route recently?
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Keep Kwara & Oyo street fares honest for the next traveler.
            </p>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onMarkAccurate}
                disabled={hasMarkedAccurate}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  hasMarkedAccurate
                    ? 'bg-[var(--success-bg)] text-[var(--success-text)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <ThumbsUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Still Accurate ({route.accurateCount})</span>
              </button>

              <button
                type="button"
                onClick={onFlagPriceChanged}
                disabled={hasFlaggedPrice}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  hasFlaggedPrice
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Price Changed ({route.priceChangedCount})</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
