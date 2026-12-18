import React, {useEffect, useRef, useState} from 'react';
import {Wifi, WifiOff} from 'lucide-react';
import {useAuth} from '../context/AuthContext';

export const OnlineStatusControl: React.FC = () => {
  const {realOnline, simulatedOffline, isEffectiveOnline, toggleSimulatedOffline} = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Connectivity status and Simulate Offline Mode"
        className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
          isEffectiveOnline
            ? 'bg-[var(--success-bg)] border-[var(--success-text)]/25 text-[var(--success-text)]'
            : 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-soft-text)]'
        }`}
      >
        {isEffectiveOnline ? (
          <>
            <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{simulatedOffline ? 'Offline (Sim)' : 'Offline'}</span>
          </>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Offline mode controls"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-xl p-4 z-50"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {isEffectiveOnline ? 'Connected Online' : 'Offline-First Mode Active'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {isEffectiveOnline
                  ? 'Gemini Voice AI and live updates are available.'
                  : !realOnline
                    ? 'No network detected. Cached routes, fares, photos, and local voice matching remain active.'
                    : 'Simulating zero-data travel. Voice AI now answers straight from your offline database.'}
              </p>
            </div>
          </div>

          <div className="mt-3.5 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Simulate Offline Mode
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Test offline routes & local VN Q&A
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={simulatedOffline}
              onClick={toggleSimulatedOffline}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                simulatedOffline
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {simulatedOffline ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
