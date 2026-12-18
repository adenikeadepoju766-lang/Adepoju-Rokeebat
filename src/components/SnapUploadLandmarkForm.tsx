import React, {useEffect, useRef, useState} from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  RotateCcw,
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

interface SnapUploadLandmarkFormProps {
  user: AuthUser;
  editingRoute?: NavigationRoute | null;
  onPublish: (route: NavigationRoute, landmark: LandmarkGuide) => void;
  onUpdate?: (route: NavigationRoute, landmark: LandmarkGuide) => void;
  onCancelEdit?: () => void;
}

const VEHICLE_TABS: {id: TransportMode; label: string}[] = [
  {id: 'keke', label: 'Keke'},
  {id: 'okada', label: 'Okada'},
  {id: 'bus', label: 'Bus / Cab'},
];

const ROUTE_CATEGORIES = [
  'Gate → Market',
  'Junction → Campus',
  'Park → Estate',
  'Market → Junction',
  'Indigene Verified',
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

function parseRouteEndpoints(route: NavigationRoute): {from: string; to: string} {
  const parts = route.routeTitle.split('→').map((p) => p.trim());
  if (parts.length >= 2) {
    return {from: parts[0], to: parts[1]};
  }
  return {from: route.origin, to: route.destinationLandmark};
}

export const SnapUploadLandmarkForm: React.FC<SnapUploadLandmarkFormProps> = ({
  user,
  editingRoute = null,
  onPublish,
  onUpdate,
  onCancelEdit,
}) => {
  const isEditing = Boolean(editingRoute);

  // Photo & Camera state
  const [imageData, setImageData] = useState<string | null>(
    editingRoute ? editingRoute.thumbnailImage : null,
  );
  const [originalKb, setOriginalKb] = useState<number | null>(null);
  const [compressedKb, setCompressedKb] = useState<number>(
    editingRoute ? editingRoute.thumbnailSizeKb : 36,
  );
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraNote, setCameraNote] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Route & Landmark details
  const initialEndpoints = editingRoute ? parseRouteEndpoints(editingRoute) : {from: '', to: ''};
  const [townId, setTownId] = useState<TownId>(() =>
    editingRoute ? editingRoute.townId : mapCityToTownId(user.city),
  );
  const [routeCategory, setRouteCategory] = useState<string>(
    editingRoute ? editingRoute.routeCategory : 'Gate → Market',
  );
  const [fromLocation, setFromLocation] = useState(initialEndpoints.from);
  const [toLocation, setToLocation] = useState(initialEndpoints.to);
  const [landmarkName, setLandmarkName] = useState(
    editingRoute ? editingRoute.destinationLandmark : '',
  );
  const [dropOffCue, setDropOffCue] = useState(editingRoute ? editingRoute.dropOffCue : '');
  const [driverCallout, setDriverCallout] = useState(
    editingRoute ? editingRoute.driverCallout : '',
  );
  const [durationMins, setDurationMins] = useState(editingRoute ? editingRoute.durationMins : 15);
  const [tipCategory, setTipCategory] = useState<LocalPulseTip['category']>(
    editingRoute?.localPulseTips[0]?.category ?? 'Safety',
  );
  const [practicalTip, setPracticalTip] = useState(
    editingRoute?.localPulseTips[0]?.text ?? '',
  );

  // Fares by vehicle & time/weather condition
  const [activeVehicle, setActiveVehicle] = useState<TransportMode>('keke');
  const [fareRanges, setFareRanges] = useState<
    Record<TransportMode, Record<FareCondition, FareRange>>
  >(() =>
    editingRoute
      ? {
          keke: {
            normal: {...editingRoute.fareRanges.keke.normal},
            rush: {...editingRoute.fareRanges.keke.rush},
            nightRain: {...editingRoute.fareRanges.keke.nightRain},
          },
          okada: {
            normal: {...editingRoute.fareRanges.okada.normal},
            rush: {...editingRoute.fareRanges.okada.rush},
            nightRain: {...editingRoute.fareRanges.okada.nightRain},
          },
          bus: {
            normal: {...editingRoute.fareRanges.bus.normal},
            rush: {...editingRoute.fareRanges.bus.rush},
            nightRain: {...editingRoute.fareRanges.bus.nightRain},
          },
        }
      : DEFAULT_FARES,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const townObj = TOWNS.find((t) => t.id === townId) ?? TOWNS[0];
  const fallbackImage =
    INITIAL_LANDMARKS.find((l) => l.townId === townId)?.image ??
    INITIAL_LANDMARKS[0].image;
  const previewImage = imageData ?? fallbackImage;

  const compressDataUrl = (sourceUrl: string, origKb: number | null) => {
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
        setOriginalKb(origKb);
        setCompressedKb(kb);
      }
    };
    img.src = sourceUrl;
  };

  const handleOpenLiveCamera = async () => {
    setCameraNote(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      nativeCameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: {ideal: 'environment'}},
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      globalThis.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {
            // Autoplay handled by muted + playsInline
          });
        }
      }, 60);
    } catch {
      setCameraNote(
        'Live camera preview is blocked in this browser. Opening device camera/photo picker instead.',
      );
      nativeCameraInputRef.current?.click();
    }
  };

  const handleCaptureSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxWidth = 640;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.62);
      const kb = Math.max(14, Math.round((compressed.length * 3) / 4 / 1024));
      setImageData(compressed);
      setOriginalKb(Math.round(kb * 5.5));
      setCompressedKb(kb);
    }
    stopCameraStream();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileKb = Math.max(1, Math.round(file.size / 1024));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        compressDataUrl(reader.result, fileKb);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromLocation.trim() || !toLocation.trim()) {
      setErrorMsg('Enter both From and To locations for this route corridor.');
      return;
    }
    if (!landmarkName.trim()) {
      setErrorMsg('Enter the exact Landmark Name newcomers should recognize.');
      return;
    }
    if (!dropOffCue.trim()) {
      setErrorMsg('Add a clear Visual Drop-Off Cue so travelers know where to alight.');
      return;
    }

    const conds: FareCondition[] = ['normal', 'rush', 'nightRain'];
    for (const v of VEHICLE_TABS) {
      for (const c of conds) {
        const range = fareRanges[v.id][c];
        if (range.min < 50 || range.max < range.min) {
          setErrorMsg(
            `Check ${v.label} fares: Min must be at least ₦50 and Max must be >= Min.`,
          );
          return;
        }
      }
    }

    setErrorMsg(null);
    stopCameraStream();

    const routeId = editingRoute ? editingRoute.id : `rt-user-${Date.now()}`;
    const neighborhood = user.neighborhood || townObj.name;
    const contributorAttribution = `${user.fullName} · ${neighborhood}, ${townObj.name}`;
    const routeTitle = `${fromLocation.trim()} → ${toLocation.trim()}`;
    const cleanCallout = driverCallout.trim() || `${landmarkName.trim()} — O wa o!`;

    const newRoute: NavigationRoute = {
      id: routeId,
      townId,
      townName: townObj.name,
      stateName: townObj.state,
      routeCategory,
      routeTitle,
      origin: fromLocation.trim(),
      destinationLandmark: landmarkName.trim(),
      dropOffCue: dropOffCue.trim(),
      driverCallout: cleanCallout,
      durationMins: Math.max(3, Math.min(180, durationMins || 15)),
      thumbnailImage: previewImage,
      thumbnailAlt: `${landmarkName.trim()} landmark in ${townObj.name}`,
      thumbnailSizeKb: compressedKb,
      lastVerified: isEditing ? 'Updated just now' : 'Just now',
      accurateCount: editingRoute ? editingRoute.accurateCount : 1,
      priceChangedCount: editingRoute ? editingRoute.priceChangedCount : 0,
      fareRanges,
      steps: [
        {
          id: `${routeId}-s1`,
          stepNumber: 1,
          label: 'Boarding Point',
          landmarkName: `${fromLocation.trim()} Pickup Bay`,
          whatToLookFor: `Look for ${activeVehicle} riders loading toward ${toLocation.trim()}.`,
          actionCue: `Confirm the ${formatFareRange(fareRanges[activeVehicle].normal)} normal fare before boarding.`,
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
          actionCue: `Tell the driver "${cleanCallout}" as soon as you spot it.`,
          minsFromStart: Math.max(3, durationMins || 15),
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
              text: `Snapped and verified on-ground by ${user.fullName} (${neighborhood}, ${townObj.name}).`,
              author: user.fullName,
              neighborhood: `${neighborhood}, ${townObj.name}`,
            },
          ],
      contributedByUserId: user.id,
      contributedByName: contributorAttribution,
    };

    const landmarkRecord: LandmarkGuide = {
      id: routeId.replace('rt-user-', 'lm-user-'),
      townId,
      townName: townObj.name,
      stateName: townObj.state,
      neighborhood,
      name: landmarkName.trim(),
      junctionCue: dropOffCue.trim(),
      dropOffCallout: `Say: "${cleanCallout}"`,
      image: previewImage,
      imageAlt: `${landmarkName.trim()} in ${townObj.name}`,
      imageSizeKb: compressedKb,
      verifiedBy: contributorAttribution,
      verifiedCount: editingRoute ? editingRoute.accurateCount : 1,
      updatedAgo: isEditing ? 'Updated just now' : 'Uploaded just now',
      contributedByUserId: user.id,
    };

    if (isEditing && onUpdate) {
      onUpdate(newRoute, landmarkRecord);
    } else {
      onPublish(newRoute, landmarkRecord);
    }

    // Reset form for next snap
    setImageData(null);
    setOriginalKb(null);
    setCompressedKb(36);
    setFromLocation('');
    setToLocation('');
    setLandmarkName('');
    setDropOffCue('');
    setDriverCallout('');
    setPracticalTip('');
  };

  return (
    <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Camera Snap + All Route & Landmark Details */}
      <div className="lg:col-span-7 space-y-5">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 px-4 py-3 text-sm font-medium text-[var(--accent-soft-text)]"
          >
            {errorMsg}
          </div>
        )}

        {/* Section 1: Snap Photo with Camera or Upload from Gallery */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              1. Snap or Upload Landmark Photo
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">
              Auto-compressed &lt; 45 KB for low-data travelers
            </span>
          </div>

          {/* Hidden Inputs: Native Camera Capture + Standard Gallery Picker */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="sr-only"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          {/* Live Camera Viewfinder */}
          {isCameraOpen && (
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-[var(--border-strong)]">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={stopCameraStream}
                  className="min-h-[44px] px-4 rounded-xl bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
                <button
                  type="button"
                  onClick={handleCaptureSnap}
                  className="min-h-[52px] px-6 rounded-full bg-[var(--accent-primary)] text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                  <span>Capture Snap</span>
                </button>
              </div>
            </div>
          )}

          {/* Captured / Uploaded Photo Preview */}
          {!isCameraOpen && imageData && (
            <div className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] aspect-[16/10] bg-[var(--bg-surface)]">
              <img
                src={imageData}
                alt="Snapped landmark preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-black/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
                <span className="font-mono tabular-nums">
                  {originalKb ? `${originalKb} KB → ` : ''}
                  {compressedKb} KB (Low-data JPEG)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleOpenLiveCamera()}
                    className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retake</span>
                  </button>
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
            </div>
          )}

          {/* Two Primary Snap / Gallery Action Buttons */}
          {!isCameraOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleOpenLiveCamera()}
                className="min-h-[54px] px-4 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Snap Photo with Camera</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[54px] px-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--bg-surface-hover)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <ImageIcon className="w-5 h-5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span>Upload from Gallery</span>
              </button>
            </div>
          )}

          {cameraNote && (
            <p className="text-xs font-medium text-[var(--accent-soft-text)]">{cameraNote}</p>
          )}
        </section>

        {/* Section 2: Route Corridor, Exact Landmark & Visual Drop-Off Cue */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            2. Route, Landmark & Drop-Off Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="snap-town"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                City / Town
              </label>
              <select
                id="snap-town"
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

            <div>
              <label
                htmlFor="snap-category"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Corridor Type
              </label>
              <select
                id="snap-category"
                value={routeCategory}
                onChange={(e) => setRouteCategory(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-primary)]"
              >
                {ROUTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="snap-from"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Route From
              </label>
              <input
                id="snap-from"
                type="text"
                required
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                placeholder="e.g., Post Office"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="snap-to"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Route To
              </label>
              <input
                id="snap-to"
                type="text"
                required
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                placeholder="e.g., Fate Roundabout"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="snap-landmark"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Exact Landmark Name
            </label>
            <input
              id="snap-landmark"
              type="text"
              required
              value={landmarkName}
              onChange={(e) => setLandmarkName(e.target.value)}
              placeholder="e.g., Fate Blue Gate & Vulcanizer Corner"
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="snap-cue"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Visual Drop-Off Cue (What should a newcomer look for?)
            </label>
            <textarea
              id="snap-cue"
              rows={2}
              required
              value={dropOffCue}
              onChange={(e) => setDropOffCue(e.target.value)}
              placeholder="e.g., Stop at the blue gate right after the vulcanizer stand, opposite the yellow pharmacy."
              className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="snap-callout"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Driver / Rider Callout Phrase (Optional)
              </label>
              <input
                id="snap-callout"
                type="text"
                value={driverCallout}
                onChange={(e) => setDriverCallout(e.target.value)}
                placeholder='e.g., "Fate Blue Gate — O wa o!"'
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="snap-mins"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Est. Trip Mins
              </label>
              <input
                id="snap-mins"
                type="number"
                min={3}
                max={120}
                value={durationMins}
                onChange={(e) => setDurationMins(Number(e.target.value) || 15)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono tabular-nums text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="snap-tip"
                className="text-xs font-semibold text-[var(--text-primary)]"
              >
                Local Safety or Practical Tip (Optional)
              </label>
              <select
                aria-label="Tip category"
                value={tipCategory}
                onChange={(e) => setTipCategory(e.target.value as LocalPulseTip['category'])}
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
              id="snap-tip"
              type="text"
              value={practicalTip}
              onChange={(e) => setPracticalTip(e.target.value)}
              placeholder="e.g., Avoid solo okada here after 8 PM; shared keke runs late."
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
          </div>
        </section>

        {/* Section 3: Fair Transport Fares (Min-Max by Vehicle & Condition) */}
        <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              3. Street Fare Ranges (₦)
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">
              Switch tabs to edit Keke, Okada, or Bus/Cab
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Vehicle fare tabs"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {id: 'normal', label: 'Normal Hours'},
                {id: 'rush', label: 'Rush Hour'},
                {id: 'nightRain', label: 'Night / Rain'},
              ] as {id: FareCondition; label: string}[]
            ).map((cond) => (
              <div
                key={cond.id}
                className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5 space-y-2.5"
              >
                <p className="text-xs font-bold text-[var(--text-primary)]">{cond.label}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                      Min (₦)
                    </label>
                    <input
                      type="number"
                      min={50}
                      step={50}
                      value={fareRanges[activeVehicle][cond.id].min}
                      onChange={(e) => updateFareField(cond.id, 'min', e.target.value)}
                      className="w-full min-h-[44px] px-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                      Max (₦)
                    </label>
                    <input
                      type="number"
                      min={50}
                      step={50}
                      value={fareRanges[activeVehicle][cond.id].max}
                      onChange={(e) => updateFareField(cond.id, 'max', e.target.value)}
                      className="w-full min-h-[44px] px-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right Column: Live Traveler Feed Preview + Publish CTA */}
      <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
        <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Live Traveler Feed Preview
            </span>
            <span className="font-mono tabular-nums text-xs text-[var(--text-secondary)]">
              {compressedKb} KB
            </span>
          </div>

          <div className="relative aspect-[16/10] bg-[var(--bg-surface)]">
            <img
              src={previewImage}
              alt={landmarkName || 'Landmark preview'}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pt-10 pb-3 px-4 flex items-end justify-between text-xs text-white">
              <span className="font-semibold">
                {fromLocation.trim() || 'Origin'} → {toLocation.trim() || 'Destination'}
              </span>
              <span>{durationMins || 15} mins</span>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--accent-primary)]">
                {townObj.name}, {townObj.state} · {routeCategory}
              </span>
              <span>By {user.fullName.split(' ')[0]}</span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
                {landmarkName.trim() || 'Exact Landmark Name'}
              </h3>
              <span className="font-mono tabular-nums text-base font-extrabold text-[var(--accent-primary)] shrink-0">
                {formatFareRange(fareRanges[activeVehicle].normal)}
              </span>
            </div>

            <div className="rounded-2xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--text-primary)]">
              <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Drop-Off Cue
              </span>
              {dropOffCue.trim() || 'Describe the gate, shop, junction, or signpost to look for.'}
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] px-5 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{isEditing ? 'Save Landmark Updates' : 'Publish Landmark & Fares'}</span>
            </button>

            {isEditing && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="w-full min-h-[46px] px-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                Cancel Editing
              </button>
            )}
          </div>
        </div>
      </aside>
    </form>
  );
};
