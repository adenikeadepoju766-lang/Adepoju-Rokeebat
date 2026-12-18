import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Compass,
} from 'lucide-react';
import {UserRole} from '../data/antilostData';
import {BrandMark} from './BrandMark';
import {OnlineStatusControl} from './OnlineStatusControl';
import {PWAInstallButton} from './PWAInstallButton';

interface RoleSelectionProps {
  initialRole: UserRole | null;
  hasActiveSession?: boolean;
  onSelectRole: (role: UserRole) => void;
  onReturnToApp?: () => void;
  onReplayOnboarding: () => void;
}

interface RoleCardOption {
  id: UserRole;
  title: string;
  summary: string;
  points: string[];
  icon: React.ComponentType<{className?: string}>;
  ctaLabel: string;
}

const ROLE_OPTIONS: RoleCardOption[] = [
  {
    id: 'traveler',
    title: "I'm a Traveler / Newcomer",
    summary: 'Get directions, see photos, check fares, use voice AI offline.',
    points: [
      'Recognize junctions with verified street photos before your stop',
      'Check fair Okada, Keke, and Bus fares for Normal, Rush & Night',
      'Ask route questions by voice in English, Yoruba, or Pidgin offline',
    ],
    icon: Compass,
    ctaLabel: 'Continue as Traveler',
  },
  {
    id: 'indigene',
    title: "I'm an Indigene / Local Contributor",
    summary: 'Upload landmark photos, verify fares, add local drop-off tips.',
    points: [
      'Upload compressed landmark photos tagged to your town & neighborhood',
      'Verify street prices when fuel or rain changes local transport fares',
      'Write exact drop-off callouts drivers recognize in Kwara and Oyo',
    ],
    icon: Camera,
    ctaLabel: 'Continue as Indigene',
  },
];

export const RoleSelection: React.FC<RoleSelectionProps> = ({
  initialRole,
  hasActiveSession = false,
  onSelectRole,
  onReturnToApp,
  onReplayOnboarding,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole ?? 'traveler');

  const activeOption = ROLE_OPTIONS.find((opt) => opt.id === selectedRole) ?? ROLE_OPTIONS[0];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReplayOnboarding}
              aria-label="Back to onboarding slides"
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

      {/* Main Role Selection Content */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="max-w-4xl w-full mx-auto">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Before sign-in · Kwara & Oyo Towns
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]">
              How will you use Antilost?
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
              Choose your starting role. You can continue as a guest traveler without an account,
              or switch and upgrade your role anytime in Profile Settings.
            </p>
          </div>

          {/* Role Cards Grid */}
          <div
            role="radiogroup"
            aria-label="Choose your Antilost role"
            className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6"
          >
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = selectedRole === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedRole(option.id)}
                  className={`group text-left rounded-3xl p-6 sm:p-7 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                    isSelected
                      ? 'bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-md'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </span>

                    <span className="inline-flex items-center gap-2 text-xs font-semibold">
                      <span
                        className={
                          isSelected
                            ? 'text-[var(--accent-primary)]'
                            : 'text-[var(--text-secondary)]'
                        }
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--text-on-accent)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />}
                      </span>
                    </span>
                  </div>

                  <h2 className="mt-5 text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-snug">
                    {option.title}
                  </h2>

                  <p className="mt-2 text-sm sm:text-base font-medium text-[var(--text-secondary)] leading-relaxed">
                    {option.summary}
                  </p>

                  <ul className="mt-5 pt-5 border-t border-[var(--border-subtle)] space-y-2.5">
                    {option.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-[var(--text-primary)] leading-snug"
                      >
                        <Check
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            isSelected
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Ergonomic Bottom Action Bar */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] pb-safe">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-[var(--text-secondary)] text-center sm:text-left">
            Next step: Quick phone/email setup or instant Guest Traveler mode
          </p>
          <button
            type="button"
            onClick={() => onSelectRole(selectedRole)}
            className="w-full sm:w-auto sm:min-w-[260px] min-h-[52px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
          >
            <span>{activeOption.ctaLabel}</span>
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
};
