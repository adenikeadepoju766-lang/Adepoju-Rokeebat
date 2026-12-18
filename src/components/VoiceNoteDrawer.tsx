import React, {useEffect, useRef, useState} from 'react';
import {
  ChevronRight,
  Loader2,
  Mic,
  MicOff,
  MonitorSmartphone,
  Send,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  FareCondition,
  NavigationRoute,
  SAMPLE_VOICE_PROMPTS,
  TransportMode,
  formatFareRange,
} from '../data/antilostData';
import {ResilientImage} from './ResilientImage';

interface VoiceNoteDrawerProps {
  routes: NavigationRoute[];
  preferredCity: string;
  isEffectiveOnline: boolean;
  lowDataMode: boolean;
  onClose: () => void;
  onOpenRouteDetail: (routeId: string) => void;
  onOpenShowDriver: (
    route: NavigationRoute,
    mode: TransportMode,
    condition: FareCondition,
  ) => void;
}

interface VoiceAssistResult {
  id: string;
  source: 'gemini' | 'offline';
  transcript: string;
  reply: string;
  matchedRoute: NavigationRoute | null;
  vehicle: TransportMode;
  condition: FareCondition;
  expectedFareText: string;
  dropOffCue: string;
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

function detectVehicle(lower: string): TransportMode {
  if (lower.includes('okada') || lower.includes('bike')) return 'okada';
  if (lower.includes('bus') || lower.includes('micra') || lower.includes('cab')) return 'bus';
  return 'keke';
}

function detectCondition(lower: string): FareCondition {
  if (lower.includes('rain') || lower.includes('night') || lower.includes('ale') || lower.includes('ojo')) {
    return 'nightRain';
  }
  if (lower.includes('rush') || lower.includes('morning') || lower.includes('irole') || lower.includes('evening')) {
    return 'rush';
  }
  return 'normal';
}

function matchLocallyOffline(
  rawQuery: string,
  routes: NavigationRoute[],
): VoiceAssistResult {
  const query = rawQuery.trim();
  const lower = query.toLowerCase();
  const vehicle = detectVehicle(lower);
  const condition = detectCondition(lower);

  // Score every route against keywords in the traveler's query
  const tokens = lower
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  let bestRoute: NavigationRoute | null = null;
  let bestScore = 0;

  for (const rt of routes) {
    const haystack = [
      rt.routeTitle,
      rt.origin,
      rt.destinationLandmark,
      rt.townName,
      rt.stateName,
      rt.routeCategory,
      rt.dropOffCue,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += tok.length >= 4 ? 3 : 1;
      }
    }
    // Helpful shorthand matching: "gate to market" -> UI Main Gate to Bodija Market
    if (lower.includes('gate') && lower.includes('market') && rt.routeCategory.toLowerCase().includes('gate')) {
      score += 5;
    }
    if (lower.includes('campus') && rt.routeCategory.toLowerCase().includes('campus')) {
      score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestRoute = rt;
    }
  }

  if (bestRoute && bestScore >= 2) {
    const range = formatFareRange(bestRoute.fareRanges[vehicle][condition]);
    return {
      id: `vn-${Date.now()}`,
      source: 'offline',
      transcript: query,
      reply: `For ${bestRoute.routeTitle}, fair ${VEHICLE_LABELS[vehicle]} fare (${CONDITION_LABELS[condition]}) is ${range}. ${bestRoute.dropOffCue}`,
      matchedRoute: bestRoute,
      vehicle,
      condition,
      expectedFareText: `${range} (${VEHICLE_LABELS[vehicle]} · ${CONDITION_LABELS[condition]})`,
      dropOffCue: bestRoute.dropOffCue,
    };
  }

  return {
    id: `vn-${Date.now()}`,
    source: 'offline',
    transcript: query,
    reply:
      'I searched your offline Kwara & Oyo route pack. Mention a town or stop like Tanke, Unilorin Gate, UI Gate, Bodija Market, Challenge, Owode, or Under-G to get exact fares and landmark photos.',
    matchedRoute: null,
    vehicle,
    condition,
    expectedFareText: '₦150 – ₦450 typical town range',
    dropOffCue: 'Confirm the junction name with the driver before boarding.',
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Audio encoding failed'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Audio read failed'));
    reader.readAsDataURL(blob);
  });
}

export const VoiceNoteDrawer: React.FC<VoiceNoteDrawerProps> = ({
  routes,
  preferredCity,
  isEffectiveOnline,
  lowDataMode,
  onClose,
  onOpenRouteDetail,
  onOpenShowDriver,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastQueryForFallback, setLastQueryForFallback] = useState<string | null>(null);
  const [result, setResult] = useState<VoiceAssistResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);

  const pressStartedAt = useRef<number>(0);
  const startedOnThisPressRef = useRef<boolean>(false);
  const pointerHandledClickRef = useRef<boolean>(false);
  const recognitionRef = useRef<{stop: () => void} | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef<string>('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [onClose]);

  const submitQuery = async (
    queryText: string,
    audioPayload?: {base64: string; mimeType: string},
  ) => {
    const cleanText = queryText.trim();
    if (!cleanText && !audioPayload) return;

    setApiError(null);
    setLastQueryForFallback(cleanText || 'How much from Gate to Market by keke?');

    // Offline-First: answer immediately from local route database when offline
    if (!isEffectiveOnline) {
      const offlineResult = matchLocallyOffline(
        cleanText || 'How much from Gate to Market by keke?',
        routes,
      );
      setResult(offlineResult);
      setTextInput('');
      return;
    }

    // Online: call server-side Gemini Interactions API (/api/voice-assist)
    setIsLoading(true);
    try {
      const compactRoutes = routes.map((rt) => ({
        id: rt.id,
        townName: rt.townName,
        stateName: rt.stateName,
        routeTitle: rt.routeTitle,
        origin: rt.origin,
        destinationLandmark: rt.destinationLandmark,
        dropOffCue: rt.dropOffCue,
        fareSummary: `Keke ${formatFareRange(rt.fareRanges.keke.normal)} normal / ${formatFareRange(rt.fareRanges.keke.rush)} rush / ${formatFareRange(rt.fareRanges.keke.nightRain)} night; Okada ${formatFareRange(rt.fareRanges.okada.normal)} normal; Bus ${formatFareRange(rt.fareRanges.bus.normal)} normal`,
      }));

      const res = await fetch('/api/voice-assist', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          query: cleanText,
          routes: compactRoutes,
          preferredCity,
          audioBase64: audioPayload?.base64,
          audioMimeType: audioPayload?.mimeType,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        transcript?: string;
        reply?: string;
        matchedRouteId?: string;
        suggestedVehicle?: string;
        suggestedCondition?: string;
        expectedFareText?: string;
        dropOffCue?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const matchedRoute =
        routes.find((rt) => rt.id === data.matchedRouteId) ?? null;
      const vehicle: TransportMode =
        data.suggestedVehicle === 'okada' || data.suggestedVehicle === 'bus'
          ? data.suggestedVehicle
          : 'keke';
      const condition: FareCondition =
        data.suggestedCondition === 'rush' || data.suggestedCondition === 'nightRain'
          ? data.suggestedCondition
          : 'normal';

      setResult({
        id: `vn-ai-${Date.now()}`,
        source: 'gemini',
        transcript: data.transcript || cleanText || 'Voice note',
        reply: data.reply || 'Here is the closest route match for your trip.',
        matchedRoute,
        vehicle,
        condition,
        expectedFareText:
          data.expectedFareText ||
          (matchedRoute
            ? formatFareRange(matchedRoute.fareRanges[vehicle][condition])
            : 'Check route details'),
        dropOffCue:
          data.dropOffCue ||
          matchedRoute?.dropOffCue ||
          'Confirm your landmark before boarding.',
      });
      setTextInput('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reach online Voice AI right now.';
      setApiError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    setMicNote(null);
    setApiError(null);
    setLiveTranscript('');
    transcriptRef.current = '';
    audioChunksRef.current = [];
    setIsRecording(true);

    // 1. Web Speech API for real-time live transcript
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => unknown})
        .webkitSpeechRecognition;

    let startedSpeech = false;
    if (SpeechRec) {
      try {
        const recognition = new SpeechRec() as {
          lang: string;
          interimResults: boolean;
          continuous: boolean;
          onresult: (event: {
            results: ArrayLike<{isFinal: boolean; 0: {transcript: string}}>;
          }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
          stop: () => void;
        };
        recognition.lang = 'en-NG';
        recognition.interimResults = true;
        recognition.continuous = true;

        recognition.onresult = (event) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i++) {
            combined += event.results[i][0].transcript;
          }
          transcriptRef.current = combined.trim();
          setLiveTranscript(combined.trim());
        };
        recognition.onerror = () => {
          // MediaRecorder or text fallback remains available
        };
        recognition.start();
        recognitionRef.current = recognition;
        startedSpeech = true;
      } catch {
        startedSpeech = false;
      }
    }

    // 2. MediaRecorder API for raw audio note capture (useful if online & SpeechRec unsupported)
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch {
        if (!startedSpeech) {
          setIsRecording(false);
          setMicNote(
            'Microphone access is blocked or unavailable. Type your question below or tap a quick phrase.',
          );
        }
      }
    } else if (!startedSpeech) {
      setIsRecording(false);
      setMicNote(
        'Voice recording is not supported in this browser. Type your question below or tap a quick phrase.',
      );
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    recognitionRef.current?.stop();
    recognitionRef.current = null;

    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;

    if (recorder && recorder.state !== 'inactive') {
      recorder.addEventListener(
        'stop',
        async () => {
          const spoken = transcriptRef.current.trim();
          if (spoken) {
            void submitQuery(spoken);
            return;
          }
          if (audioChunksRef.current.length > 0 && isEffectiveOnline) {
            try {
              const mimeType = recorder.mimeType || 'audio/webm';
              const blob = new Blob(audioChunksRef.current, {type: mimeType});
              const base64 = await blobToBase64(blob);
              void submitQuery('', {base64, mimeType});
              return;
            } catch {
              // Fall through to gentle message
            }
          }
          setMicNote('No speech detected. Try speaking closer or tap a quick phrase below.');
        },
        {once: true},
      );
      recorder.stop();
    } else {
      const spoken = transcriptRef.current.trim();
      if (spoken) {
        void submitQuery(spoken);
      } else {
        setMicNote('No speech captured. Type below or tap one of the quick questions.');
      }
    }
  };

  const handleMicPointerDown = () => {
    pointerHandledClickRef.current = true;
    pressStartedAt.current = Date.now();
    if (!isRecording) {
      startedOnThisPressRef.current = true;
      void startRecording();
    } else {
      startedOnThisPressRef.current = false;
    }
  };

  const handleMicPointerUp = () => {
    const heldMs = Date.now() - pressStartedAt.current;
    if (startedOnThisPressRef.current) {
      // User started recording on this press: stop if held (>350ms), otherwise stay recording (tap-to-start)
      if (heldMs > 350 && isRecording) {
        stopRecording();
      }
      startedOnThisPressRef.current = false;
    } else if (isRecording) {
      // User tapped while already recording -> tap-to-stop
      stopRecording();
    }
    globalThis.setTimeout(() => {
      pointerHandledClickRef.current = false;
    }, 80);
  };

  const handleMicClick = () => {
    // Keyboard / assistive click fallback when pointer events didn't fire
    if (pointerHandledClickRef.current) return;
    if (isRecording) {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  const toggleListenTTS = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vn-drawer-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg bg-[var(--bg-card)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-3xl border border-[var(--border-subtle)] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              {isEffectiveOnline ? (
                <span className="inline-flex items-center gap-1 text-[var(--success-text)]">
                  <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Online · Gemini AI Ready</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Offline · Local Route Database</span>
                </span>
              )}
            </div>
            <h2 id="vn-drawer-title" className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
              Voice-Note Assistant
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Press-and-Hold or Tap Mic Pad */}
          <div className="rounded-3xl bg-[var(--bg-surface)] p-5 text-center">
            <button
              type="button"
              onPointerDown={handleMicPointerDown}
              onPointerUp={handleMicPointerUp}
              onClick={handleMicClick}
              className={`w-full min-h-[64px] px-5 rounded-2xl font-bold text-base inline-flex items-center justify-center gap-3 transition-all active:scale-[0.98] select-none cursor-pointer ${
                isRecording
                  ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                  : 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] hover:bg-[var(--accent-primary-hover)]'
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span>Recording... Release or Tap to Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span>Hold or Tap to Record Voice Note</span>
                </>
              )}
            </button>

            <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
              Ask naturally in English, Yoruba, or Pidgin (e.g., “How much from Gate to Market by
              keke?”)
            </p>

            {/* Live Transcript Readout */}
            {(isRecording || liveTranscript) && (
              <div className="mt-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 text-left">
                <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                  {isRecording ? 'Live Transcript' : 'Captured Transcript'}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {liveTranscript ? `“${liveTranscript}”` : 'Listening for your voice...'}
                </p>
              </div>
            )}

            {micNote && (
              <p className="mt-2.5 text-xs font-medium text-[var(--accent-soft-text)]">{micNote}</p>
            )}
          </div>

          {/* Text Input Fallback for Noisy Streets */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuery(textInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Noisy street? Type your question here..."
              aria-label="Type your route or fare question"
              className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={isLoading || !textInput.trim()}
              aria-label="Submit text question"
              className="min-h-[48px] min-w-[48px] rounded-2xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] flex items-center justify-center hover:bg-[var(--btn-neutral-hover)] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {/* Quick One-Tap Prompts */}
          <div className="flex flex-wrap gap-1.5">
            {[
              {
                label: 'Gate → Market (Keke)',
                query: 'How much from UI Gate to Bodija Market by keke?',
              },
              ...SAMPLE_VOICE_PROMPTS.map((p) => ({
                label: `${p.lang}: ${p.searchTerm}`,
                query: p.prompt,
              })),
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setLiveTranscript(chip.query);
                  void submitQuery(chip.query);
                }}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-5 flex items-center gap-3 text-sm text-[var(--text-secondary)]">
              <Loader2 className="w-5 h-5 text-[var(--accent-primary)] animate-spin shrink-0" />
              <span>Matching Kwara & Oyo fares with Gemini AI...</span>
            </div>
          )}

          {/* Honest Online Error + Instant Local Offline Fallback Action */}
          {apiError && !isLoading && (
            <div
              role="alert"
              className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 p-4 space-y-2.5"
            >
              <p className="text-xs font-semibold text-[var(--accent-soft-text)]">
                Online Voice AI unavailable: {apiError}
              </p>
              {lastQueryForFallback && (
                <button
                  type="button"
                  onClick={() => {
                    setApiError(null);
                    setResult(matchLocallyOffline(lastQueryForFallback, routes));
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold cursor-pointer"
                >
                  Match Instantly with Offline Route Database
                </button>
              )}
            </div>
          )}

          {/* Structured Response Card */}
          {result && !isLoading && (
            <article className="rounded-3xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Header + Listen TTS Button */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                      {result.source === 'gemini'
                        ? 'Gemini Voice AI · Grounded in Local Routes'
                        : 'Offline Route Pack Match · Zero Data'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      You asked: “{result.transcript}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      toggleListenTTS(
                        `${result.reply} Expected fare: ${result.expectedFareText}. Drop off cue: ${result.dropOffCue}`,
                      )
                    }
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSpeaking
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Friendly Answer */}
                <p className="text-sm sm:text-base font-medium text-[var(--text-primary)] leading-relaxed">
                  {result.reply}
                </p>

                {/* Expected Fare Highlight */}
                <div className="rounded-2xl bg-[var(--accent-soft)] px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--accent-soft-text)]">
                    Expected Fare
                  </span>
                  <span className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-[var(--accent-primary)]">
                    {result.expectedFareText}
                  </span>
                </div>

                {/* Drop-Off Cue */}
                <div className="rounded-2xl bg-[var(--bg-surface)] px-4 py-3">
                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Drop-Off Cue
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    {result.dropOffCue}
                  </p>
                </div>

                {/* Matched Landmark Photo Preview + Quick Actions */}
                {result.matchedRoute && (
                  <div className="space-y-3 pt-1">
                    <div className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] aspect-[16/9] bg-[var(--bg-surface)]">
                      <ResilientImage
                        src={result.matchedRoute.thumbnailImage}
                        alt={result.matchedRoute.thumbnailAlt}
                        sizeKb={result.matchedRoute.thumbnailSizeKb}
                        lowDataMode={lowDataMode}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pt-8 pb-2.5 px-3.5 flex items-end justify-between text-xs text-white">
                        <span className="font-semibold">
                          {result.matchedRoute.destinationLandmark}
                        </span>
                        <span className="font-mono tabular-nums">
                          {result.matchedRoute.thumbnailSizeKb} KB
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const targetId = result.matchedRoute!.id;
                          onClose();
                          onOpenRouteDetail(targetId);
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>View Steps</span>
                        <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const target = result.matchedRoute!;
                          onClose();
                          onOpenShowDriver(target, result.vehicle, result.condition);
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MonitorSmartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Show Driver</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
};
