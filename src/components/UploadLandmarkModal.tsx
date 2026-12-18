import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Trash2,
  X,
} from 'lucide-react';
import {
  FareCondition,
  FareRange,
  INITIAL_LANDMARKS,
  LandmarkGuide,
  LocalPulseTip,
  NavigationRoute,
  TOWNS,
  TownId,
  TransportMode,
  formatFareRange,
  mapCityToTownId,
} from '../data/antilostData';
import {AuthUser} from '../context/AuthContext';

interface UploadLandmarkModalProps {
  user: AuthUser;
  onClose: () => void;
  onPublish: (route: NavigationRoute, landmark: LandmarkGuide) => void;
}

type UploadStep = 1 | 2 | 3;

const VEHICLE_TABS: {id: TransportMode; label: string}[] = [
  {id: 'keke', label: 'Keke'},
  {id: 'okada', label: 'Okada'},
  {id: 'bus', label: 'Bus / Cab'},
];

const TIP_CATEGORIES: LocalPulseTip['category'][] = [
  'Safety',
  'Morning Traffic',
  'Boarding Tip',
  'Rain & Night',
];

const DEFAULT_FARES: Record<TransportMode, Record<FareCondition, FareRange>> = {
  keke: {
    normal: {min: 200, max: 250},
    rush: {min: 300, max: 350},
    nightRain: {min: 350, max: 450},
  },
  okada: {
    normal: {min: 250, max: 300},
    rush: {min: 350, max: 400},
    nightRain: {min: 450, max: 500},
  },
  bus: {
    normal: {min: 150, max: 200},
    rush: {min: 200, max: 250},
    nightRain: {min: 300, max: 350},
  },
};

export const UploadLandmarkModal: React.FC<UploadLandmarkModalProps> = ({
  user,
  onClose,
  onPublish,
}) => {
  const [step, setStep] = useState<UploadStep>(1);

  // Step 1: Landmark & Photo
  const [townId, setTownId] = useState<TownId>(() => mapCityToTownId(user.city));
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [landmarkName, setLandmarkName] = useState('');
  const [dropOffCue, setDropOffCue] = useState('');
  const [tipCategory, setTipCategory] = useState<LocalPulseTip['category']>('Safety');
  const [practicalTip, setPracticalTip] = useState('');

  // Compressed image state
  const [imageData, setImageData] = useState<string | null>(null);
  const [originalKb, setOriginalKb] = useState<number | null>(null);
  const [compressedKb, setCompressedKb] = useState<number>(36);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 2: Vehicle & Min-Max Fare Ranges
  const [activeVehicle, setActiveVehicle] = useState<TransportMode>('keke');
  const [fareRanges, setFareRanges] =
    useState<Record<TransportMode, Record<FareCondition, FareRange>>>(DEFAULT_FARES);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const townObj = TOWNS.find((t) => t.id === townId) ?? TOWNS[0];
  const fallbackImage =
    INITIAL_LANDMARKS.find((l) => l.townId === townId)?.image ??
    INITIAL_LANDMARKS[0].image;
  const previewImage = imageData ?? fallbackImage;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOriginalKb(Math.max(1, Math.round(file.size / 1024)));

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.6);
          const kb = Math.max(12, Math.round((compressed.length * 3) / 4 / 1024));
          setImageData(compressed);
          setCompressedKb(kb);
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const updateFareField = (
    condition: FareCondition,
    bound: 'min' | 'max',
    rawValue: string,
  ) => {
    const num = Math.max(0, Number(rawValue) || 0);
    setFareRanges((prev) => ({
      ...prev,
      [activeVehicle]: {
        ...prev[activeVehicle],
        [condition]: {
          ...prev[activeVehicle][condition],
          [bound]: num,
        },
      },
    }));
  };

  const validateStep1 = (): boolean => {
    if (!fromLocation.trim() || !toLocation.trim()) {
      setErrorMsg('Enter both From and To locations for the route corridor.');
      return false;
    }
    if (!landmarkName.trim()) {
      setErrorMsg('Enter the exact Landmark Name newcomers should recognize.');
      return false;
    }
    if (!dropOffCue.trim()) {
      setErrorMsg('Describe what a newcomer should look for at the drop-off.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    const current = fareRanges[activeVehicle];
    const conds: FareCondition[] = ['normal', 'rush', 'nightRain'];
    for (const c of conds) {
      if (current[c].min < 50 || current[c].max < current[c].min) {
        setErrorMsg('Ensure every Min fare is at least ₦50 and Max is greater than or equal to Min.');
        return false;
      }
    }
    setErrorMsg(null);
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = () => {
    const routeId = `rt-user-${Date.now()}`;
    const neighborhood = user.neighborhood || townObj.name;
    const contributorAttribution = `${user.fullName} · ${neighborhood}, ${townObj.name}`;
    const routeTitle = `${fromLocation.trim()} → ${toLocation.trim()}`;

    const newRoute: NavigationRoute = {
      id: routeId,
      townId,
      townName: townObj.name,
      stateName: townObj.state,
      routeCategory: 'Indigene Verified',
      routeTitle,
      origin: fromLocation.trim(),
      destinationLandmark: landmarkName.trim(),
      dropOffCue: dropOffCue.trim(),
      driverCallout: `${landmarkName.trim()} — O wa o!`,
      durationMins: 15,
      thumbnailImage: previewImage,
      thumbnailAlt: `${landmarkName.trim()} drop-off landmark in ${townObj.name}`,
      thumbnailSizeKb: compressedKb,
      lastVerified: 'Just now',
      accurateCount: 1,
      priceChangedCount: 0,
      fareRanges,
      steps: [
        {
          id: `${routeId}-s1`,
          stepNumber: 1,
          label: 'Boarding Point',
          landmarkName: `${fromLocation.trim()} Pickup Bay`,
          whatToLookFor: `Look for ${activeVehicle} riders loading toward ${toLocation.trim()}.`,
          actionCue: `Confirm the ${formatFareRange(fareRanges[activeVehicle].normal)} normal rate before boarding.`,
          minsFromStart: 0,
          image: fallbackImage,
          imageAlt: `Boarding area at ${fromLocation.trim()}`,
          imageSizeKb: 38,
        },
        {
          id: `${routeId}-s2`,
          stepNumber: 2,
          label: 'Exact Drop-Off',
          landmarkName: landmarkName.trim(),
          whatToLookFor: dropOffCue.trim(),
          actionCue: `Tell the driver "${landmarkName.trim()}, O wa o!" as soon as you spot it.`,
          minsFromStart: 15,
          image: previewImage,
          imageAlt: `${landmarkName.trim()} in ${townObj.name}`,
          imageSizeKb: compressedKb,
        },
      ],
      localPulseTips: practicalTip.trim()
        ? [
            {
              id: `${routeId}-tip`,
              category: tipCategory,
              text: practicalTip.trim(),
              author: user.fullName,
              neighborhood: `${neighborhood}, ${townObj.name}`,
            },
          ]
        : [
            {
              id: `${routeId}-tip-default`,
              category: 'Boarding Tip',
              text: `Verified on-ground by local contributor ${user.fullName} from ${neighborhood}.`,
              author: user.fullName,
              neighborhood: `${neighborhood}, ${townObj.name}`,
            },
          ],
    };

    const landmarkRecord: LandmarkGuide = {
      id: `lm-user-${Date.now()}`,
      townId,
      townName: townObj.name,
      stateName: townObj.state,
      neighborhood,
      name: landmarkName.trim(),
      junctionCue: dropOffCue.trim(),
      dropOffCallout: `Say: "${landmarkName.trim()}, I dey drop here."`,
      image: previewImage,
      imageAlt: `${landmarkName.trim()} in ${townObj.name}`,
      imageSizeKb: compressedKb,
      verifiedBy: contributorAttribution,
      verifiedCount: 1,
      updatedAgo: 'Uploaded just now',
      contributedByUserId: user.id,
    };

    onPublish(newRoute, landmarkRecord);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
    >
      <div className="w-full sm:max-w-xl bg-[var(--bg-card)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-3xl border border-[var(--border-subtle)] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="font-mono tabular-nums text-xs text-[var(--accent-primary)] font-semibold">
              Step {step} of 3 · {user.neighborhood || user.city} Contributor
            </p>
            <h2 id="upload-modal-title" className="text-lg font-bold text-[var(--text-primary)]">
              {step === 1 && 'Landmark Photo & Drop-Off Cue'}
              {step === 2 && 'Set Fair Street Fare Ranges'}
              {step === 3 && 'Review & Publish to Traveler Feed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload form"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Step Progress Strip */}
        <div className="grid grid-cols-3 gap-1.5 px-5 pt-3 shrink-0">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? 'bg-[var(--accent-primary)]' : 'bg-[var(--bg-surface)]'
              }`}
            />
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 px-4 py-3 text-sm font-medium text-[var(--accent-soft-text)]"
            >
              {errorMsg}
            </div>
          )}

          {/* STEP 1: PHOTO + CORRIDOR + DROP-OFF CUE */}
          {step === 1 && (
            <>
              {/* Low-Data Image Upload */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Landmark Photo
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    Auto-compressed &lt; 45 KB for low-data phones
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {imageData ? (
                  <div className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] aspect-[16/9] bg-[var(--bg-surface)]">
                    <img
                      src={imageData}
                      alt="Uploaded landmark preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/80 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-white">
                      <span className="font-mono tabular-nums">
                        {originalKb ? `${originalKb} KB → ` : ''}
                        {compressedKb} KB (Low-data ready)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setImageData(null);
                          setOriginalKb(null);
                          setCompressedKb(36);
                        }}
                        className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[76px] px-4 py-3 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface)] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <Camera className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>Upload Landmark Photo</span>
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      Client-side JPEG compression keeps previews crisp on 2G/3G networks
                    </span>
                  </button>
                )}
              </div>

              {/* City / Town */}
              <div>
                <label
                  htmlFor="up-town"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  City / Town
                </label>
                <select
                  id="up-town"
                  value={townId}
                  onChange={(e) => setTownId(e.target.value as TownId)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
                >
                  {TOWNS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.state} State)
                    </option>
                  ))}
                </select>
              </div>

              {/* Route / Corridor (From -> To) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="up-from"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Route From
                  </label>
                  <input
                    id="up-from"
                    type="text"
                    value={fromLocation}
                    onChange={(e) => setFromLocation(e.target.value)}
                    placeholder="e.g., Post Office"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="up-to"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Route To
                  </label>
                  <input
                    id="up-to"
                    type="text"
                    value={toLocation}
                    onChange={(e) => setToLocation(e.target.value)}
                    placeholder="e.g., Fate Roundabout"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                  />
                </div>
              </div>

              {/* Landmark Name */}
              <div>
                <label
                  htmlFor="up-landmark"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Exact Landmark Name
                </label>
                <input
                  id="up-landmark"
                  type="text"
                  value={landmarkName}
                  onChange={(e) => setLandmarkName(e.target.value)}
                  placeholder="e.g., Fate Blue Gate & Vulcanizer Corner"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
              </div>

              {/* Visual Drop-Off Cue */}
              <div>
                <label
                  htmlFor="up-cue"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Visual Drop-Off Cue (What should a newcomer look for?)
                </label>
                <textarea
                  id="up-cue"
                  rows={2}
                  value={dropOffCue}
                  onChange={(e) => setDropOffCue(e.target.value)}
                  placeholder="e.g., Stop at the blue gate right after the vulcanizer stand, opposite the yellow pharmacy."
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
              </div>

              {/* Optional Safety / Practical Tip */}
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="up-tip"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Safety or Practical Tip (Optional)
                  </label>
                  <select
                    aria-label="Tip category"
                    value={tipCategory}
                    onChange={(e) =>
                      setTipCategory(e.target.value as LocalPulseTip['category'])
                    }
                    className="text-xs font-semibold bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-lg px-2.5 py-1 border border-[var(--border-subtle)]"
                  >
                    {TIP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  id="up-tip"
                  type="text"
                  value={practicalTip}
                  onChange={(e) => setPracticalTip(e.target.value)}
                  placeholder="e.g., Avoid solo okada here after 8 PM; shared keke runs late."
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
                />
              </div>
            </>
          )}

          {/* STEP 2: FARE ENTRY BY VEHICLE & CONDITION */}
          {step === 2 && (
            <>
              <p className="text-sm text-[var(--text-secondary)]">
                Choose vehicle type and set realistic street Min–Max fares (₦) for{' '}
                <strong className="text-[var(--text-primary)]">
                  {fromLocation} → {toLocation}
                </strong>
                .
              </p>

              {/* Vehicle Type Tabs */}
              <div
                role="tablist"
                aria-label="Select vehicle type"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-surface)]"
              >
                {VEHICLE_TABS.map((v) => {
                  const active = activeVehicle === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveVehicle(v.id)}
                      className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>

              {/* Min-Max Inputs for Normal / Rush Hour / Night & Rain */}
              <div className="space-y-3">
                {(
                  [
                    {id: 'normal', label: 'Normal Hours', hint: 'Midday, standard street traffic'},
                    {id: 'rush', label: 'Rush Hour', hint: '7–9 AM or 4–7 PM peak queues'},
                    {id: 'nightRain', label: 'Night / Rain', hint: 'After dark or rainfall rates'},
                  ] as {id: FareCondition; label: string; hint: string}[]
                ).map((cond) => (
                  <div
                    key={cond.id}
                    className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-2.5">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {cond.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">{cond.hint}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                          Min Fare (₦)
                        </label>
                        <input
                          type="number"
                          min={50}
                          step={50}
                          value={fareRanges[activeVehicle][cond.id].min}
                          onChange={(e) => updateFareField(cond.id, 'min', e.target.value)}
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                          Max Fare (₦)
                        </label>
                        <input
                          type="number"
                          min={50}
                          step={50}
                          value={fareRanges[activeVehicle][cond.id].max}
                          onChange={(e) => updateFareField(cond.id, 'max', e.target.value)}
                          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* STEP 3: REVIEW & LIVE TRAVELER FEED PREVIEW */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                This entry will publish straight into the shared{' '}
                <strong className="text-[var(--text-primary)]">Traveler Feed</strong> tagged with
                your verified neighborhood.
              </p>

              <div className="rounded-3xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden">
                <div className="relative aspect-[16/9] bg-[var(--bg-surface)]">
                  <img
                    src={previewImage}
                    alt={landmarkName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pt-10 pb-3 px-4 flex items-end justify-between text-xs text-white">
                    <span className="font-semibold">
                      {fromLocation} → {toLocation}
                    </span>
                    <span className="font-mono tabular-nums">{compressedKb} KB</span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {townObj.name}, {townObj.state} · {user.neighborhood || 'Local'}
                    </span>
                    <span>By {user.fullName}</span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">
                      {landmarkName}
                    </h3>
                    <span className="font-mono tabular-nums text-base font-extrabold text-[var(--accent-primary)] shrink-0">
                      {formatFareRange(fareRanges[activeVehicle].normal)}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    <strong className="text-[var(--text-primary)]">Drop-Off Cue:</strong>{' '}
                    {dropOffCue}
                  </p>

                  {practicalTip.trim() && (
                    <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                      <strong className="text-[var(--accent-primary)]">{tipCategory}:</strong>{' '}
                      {practicalTip}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer Actions */}
        <div className="px-5 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0 pb-safe">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep((prev) => (prev - 1) as UploadStep);
              }}
              className="min-h-[48px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[48px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              <span>{step === 1 ? 'Next: Street Fares' : 'Next: Review'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[48px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Publish to Traveler Feed</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
