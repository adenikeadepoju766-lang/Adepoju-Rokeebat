import React, {useEffect, useState} from 'react';
import {Volume2, X} from 'lucide-react';
import {
  FareCondition,
  NavigationRoute,
  TransportMode,
  formatFareRange,
  isModeUnavailable,
} from '../data/antilostData';
import {ResilientImage} from './ResilientImage';

interface ShowDriverModalProps {
  route: NavigationRoute;
  initialMode: TransportMode;
  initialCondition: FareCondition;
  onClose: () => void;
}

const VEHICLE_LABELS: Record<TransportMode, string> = {
  keke: 'Keke',
  okada: 'Okada',
  bus: 'Bus / Cab',
};

const CONDITION_LABELS: Record<FareCondition, string> = {
  normal: 'Normal',
  rush: 'Rush Hour',
  nightRain: 'Night / Rain',
};

export const ShowDriverModal: React.FC<ShowDriverModalProps> = ({
  route,
  initialMode,
  initialCondition,
  onClose,
}) => {
  const [mode, setMode] = useState<TransportMode>(() =>
    isModeUnavailable(route, initialMode) ? 'okada' : initialMode,
  );
  const [condition, setCondition] = useState<FareCondition>(initialCondition);
  const [speaking, setSpeaking] = useState(false);

  const destinationStep = route.steps[route.steps.length - 1];
  const destinationImage = destinationStep?.image ?? route.thumbnailImage;
  const destinationAlt = destinationStep?.imageAlt ?? route.thumbnailAlt;
  const activeRange = route.fareRanges[mode][condition];
  const formattedFare = formatFareRange(activeRange);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const speakDestination = () => {
    const phrase = `Please drop me at ${route.destinationLandmark}. ${route.driverCallout}. Fair ${VEHICLE_LABELS[mode]} price is ${activeRange.min} to ${activeRange.max} Naira.`;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeaking(true);
      globalThis.setTimeout(() => setSpeaking(false), 1800);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = 0.92;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-card-destination"
      className="fixed inset-0 z-50 bg-white text-black flex flex-col overflow-y-auto"
    >
      {/* Ultra-High-Contrast Top Bar */}
      <div className="sticky top-0 z-10 bg-white border-b-2 border-black px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <span className="text-sm font-bold tracking-tight text-black">
          Show Driver / Rider Card · {route.townName}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close driver card"
          className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-black hover:bg-neutral-100 cursor-pointer"
        >
          <X className="w-6 h-6" aria-hidden="true" />
        </button>
      </div>

      {/* Main High-Contrast Outdoor Display */}
      <div className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          {/* Extra-large Destination Photo */}
          <div className="relative rounded-3xl overflow-hidden border-2 border-black aspect-[16/10] bg-neutral-100">
            <ResilientImage
              src={destinationImage}
              alt={destinationAlt}
              sizeKb={destinationStep?.imageSizeKb ?? route.thumbnailSizeKb}
            />
          </div>

          {/* Giant Landmark Name & Drop-Off Cue */}
          <div className="rounded-3xl border-2 border-black bg-white p-5">
            <p className="text-xs font-bold text-[#B83D19]">
              DESTINATION DROP-OFF · {route.townName.toUpperCase()}
            </p>
            <h2
              id="driver-card-destination"
              className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-black leading-[1.08]"
            >
              {route.destinationLandmark}
            </h2>
            <p className="mt-3 text-base sm:text-lg font-semibold text-black leading-snug">
              “{route.driverCallout}”
            </p>
            <p className="mt-2 text-sm text-neutral-800 leading-relaxed">
              {route.dropOffCue}
            </p>
          </div>

          {/* Giant Expected Fare Range Block */}
          <div className="rounded-3xl border-2 border-[#B83D19] bg-[#FFF5F2] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-[#8F2C10]">
                EXPECTED FAIR FARE ({VEHICLE_LABELS[mode]} · {CONDITION_LABELS[condition]})
              </span>
              <span className="text-xs font-semibold text-neutral-700">
                Verified {route.lastVerified}
              </span>
            </div>

            <p className="mt-2 font-mono tabular-nums text-4xl sm:text-5xl font-extrabold text-black tracking-tight">
              {formattedFare}
            </p>

            {/* Quick In-Card Vehicle & Condition Adjusters */}
            <div className="mt-4 pt-3.5 border-t border-[#B83D19]/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['keke', 'okada', 'bus'] as TransportMode[]).map((v) => {
                  const unavailable = isModeUnavailable(route, v);
                  return (
                    <button
                      key={v}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        if (!unavailable) setMode(v);
                      }}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                        unavailable
                          ? 'bg-neutral-100 text-neutral-400 border-neutral-300 line-through cursor-not-allowed'
                          : mode === v
                            ? 'bg-black text-white border-black cursor-pointer'
                            : 'bg-white text-black border-black/30 hover:bg-neutral-100 cursor-pointer'
                      }`}
                    >
                      {unavailable ? `No ${VEHICLE_LABELS[v]}` : VEHICLE_LABELS[v]}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1.5">
                {(['normal', 'rush', 'nightRain'] as FareCondition[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCondition(c)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      condition === c
                        ? 'bg-[#B83D19] text-white border-[#B83D19]'
                        : 'bg-white text-black border-black/30 hover:bg-neutral-100'
                    }`}
                  >
                    {CONDITION_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Thumb-Zone Actions */}
        <div className="grid grid-cols-2 gap-3 pb-safe pt-2">
          <button
            type="button"
            onClick={speakDestination}
            className="min-h-[54px] px-4 rounded-2xl border-2 border-black bg-white text-black text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-neutral-100 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{speaking ? 'Speaking...' : 'Play Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[54px] px-4 rounded-2xl bg-black text-white text-sm sm:text-base font-bold inline-flex items-center justify-center hover:bg-neutral-800 active:scale-[0.98] transition-all cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
