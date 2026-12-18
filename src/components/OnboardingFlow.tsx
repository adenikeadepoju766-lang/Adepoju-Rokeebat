import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Mic,
  Wallet,
  Download,
} from 'lucide-react';
import {FareCondition, ONBOARDING_SLIDES} from '../data/antilostData';
import {BrandMark} from './BrandMark';
import {OnlineStatusControl} from './OnlineStatusControl';
import {ResilientImage} from './ResilientImage';
import {PWAInstallButton} from './PWAInstallButton';

interface OnboardingFlowProps {
  onComplete: () => void;
  onSkip: () => void;
}

const SAMPLE_FARES: Record<
  FareCondition,
  {label: string; okada: string; keke: string; bus: string}
> = {
  normal: {label: 'Normal', okada: '₦250', keke: '₦200', bus: '₦150'},
  rush: {label: 'Rush Hour', okada: '₦350', keke: '₦300', bus: '₦250'},
  nightRain: {label: 'Night / Rain', okada: '₦450', keke: '₦400', bus: '₦350'},
};

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  onComplete,
  onSkip,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [previewCondition, setPreviewCondition] = useState<FareCondition>('normal');

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef<boolean | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const totalSlides = ONBOARDING_SLIDES.length;
  const isLastSlide = activeIndex === totalSlides - 1;

  const goNext = useCallback(() => {
    if (activeIndex < totalSlides - 1) {
      setActiveIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  }, [activeIndex, totalSlides, onComplete]);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }
  }, [activeIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  const startDrag = (clientX: number, clientY: number) => {
    touchStartX.current = clientX;
    touchStartY.current = clientY;
    isHorizontalSwipe.current = null;
    setIsDragging(true);
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = clientX - touchStartX.current;
    const dy = clientY - touchStartY.current;

    if (isHorizontalSwipe.current === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      isHorizontalSwipe.current = Math.abs(dx) > Math.abs(dy);
    }

    if (isHorizontalSwipe.current) {
      const resistance =
        (activeIndex === 0 && dx > 0) || (activeIndex === totalSlides - 1 && dx < 0)
          ? 0.25
          : 1;
      setDragOffset(dx * resistance);
    }
  };

  const endDrag = () => {
    if (touchStartX.current === null) return;
    const width = containerRef.current?.offsetWidth || 360;
    const threshold = Math.min(80, width * 0.18);

    if (dragOffset < -threshold && activeIndex < totalSlides - 1) {
      setActiveIndex((prev) => prev + 1);
    } else if (dragOffset > threshold && activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }

    touchStartX.current = null;
    touchStartY.current = null;
    isHorizontalSwipe.current = null;
    setDragOffset(0);
    setIsDragging(false);
  };

  const slideIcons = [Camera, Wallet, Mic];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact Header (<= 56px height) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <BrandMark size="sm" />

          <div className="flex items-center gap-2.5 sm:gap-4">
            <OnlineStatusControl />

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] px-3 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-lg"
            >
              Skip
            </button>
          </div>
        </div>
      </header>

      {/* Swipeable Slides Viewport */}
      <main
        ref={containerRef}
        className="flex-1 flex flex-col justify-center overflow-hidden select-none touch-pan-y"
        onTouchStart={(e) => startDrag(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchMove={(e) => moveDrag(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={endDrag}
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          startDrag(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (!isDragging) return;
          moveDrag(e.clientX, e.clientY);
        }}
        onMouseUp={endDrag}
        onMouseLeave={() => {
          if (isDragging) endDrag();
        }}
      >
        <div
          className="flex w-full will-change-transform"
          style={{
            transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffset}px), 0, 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {ONBOARDING_SLIDES.map((slide, idx) => {
            const SlideIcon = slideIcons[idx];
            return (
              <section
                key={slide.id}
                aria-hidden={activeIndex !== idx}
                className="w-full shrink-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10"
              >
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
                  {/* Visual Anchor Column */}
                  <div className="lg:col-span-7">
                    <div className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] aspect-[4/3] shadow-sm">
                      <ResilientImage
                        src={slide.image}
                        alt={slide.imageAlt}
                        sizeKb={slide.imageSizeKb}
                      />

                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/45 to-transparent pt-14 pb-4 px-4 sm:px-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/85">
                          <span className="font-medium">{slide.locationCaption}</span>
                          <span className="font-mono tabular-nums text-white/80">
                            {slide.imageSizeKb} KB preview
                          </span>
                        </div>
                        <p className="mt-1 text-sm sm:text-base font-semibold text-white leading-snug">
                          {slide.calloutBadge}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Editorial Copy & Interactive Proof Column */}
                  <div className="lg:col-span-5 flex flex-col justify-center">
                    <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <SlideIcon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono tabular-nums">{slide.stepLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Kwara & Oyo Guide</span>
                    </div>

                    <h1 className="mt-3.5 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                      {slide.title}
                    </h1>

                    <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
                      {slide.subtitle}
                    </p>

                    {idx === 0 && (
                      <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            Verified Local Landmark Photos
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {slide.highlightNote}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[var(--success-text)] shrink-0">
                          &lt; 45 KB
                        </span>
                      </div>
                    )}

                    {idx === 1 && (
                      <div className="mt-5 pt-4 border-t border-[var(--border-subtle)]">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            Tanke · Unilorin Fare Preview
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            Tap time condition
                          </span>
                        </div>
                        <div
                          role="tablist"
                          aria-label="Fare time conditions"
                          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface)]"
                        >
                          {(Object.keys(SAMPLE_FARES) as FareCondition[]).map((key) => (
                            <button
                              key={key}
                              type="button"
                              role="tab"
                              aria-selected={previewCondition === key}
                              onClick={() => setPreviewCondition(key)}
                              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                previewCondition === key
                                  ? 'bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)]'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {SAMPLE_FARES[key].label}
                            </button>
                          ))}
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2.5">
                            <p className="text-xs text-[var(--text-secondary)]">Okada</p>
                            <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[var(--text-primary)]">
                              {SAMPLE_FARES[previewCondition].okada}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2.5">
                            <p className="text-xs text-[var(--text-secondary)]">Keke</p>
                            <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[var(--accent-primary)]">
                              {SAMPLE_FARES[previewCondition].keke}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2.5">
                            <p className="text-xs text-[var(--text-secondary)]">Bus</p>
                            <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[var(--text-primary)]">
                              {SAMPLE_FARES[previewCondition].bus}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {idx === 2 && (
                      <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                            <Download
                              className="w-4 h-4 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                            <span>Ilorin & Ibadan Offline Route Packs</span>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-[var(--success-text)]">
                            1.4 MB
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {slide.highlightNote}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Bottom Ergonomic Thumb-Zone Controls */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] pb-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div
            className="flex items-center justify-center sm:justify-start gap-2"
            role="tablist"
            aria-label="Onboarding steps"
          >
            {ONBOARDING_SLIDES.map((slide, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to step ${idx + 1}: ${slide.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className="min-h-[44px] px-1 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-lg"
                >
                  <span
                    className={`block h-2 rounded-full transition-all duration-200 ${
                      active
                        ? 'w-9 bg-[var(--accent-primary)]'
                        : 'w-2.5 bg-[var(--border-strong)] hover:opacity-80'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="min-h-[52px] min-w-[52px] px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] inline-flex items-center justify-center hover:bg-[var(--bg-surface)] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={goNext}
              className="flex-1 sm:flex-none sm:min-w-[220px] min-h-[52px] px-6 rounded-2xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
            >
              <span>{isLastSlide ? 'Choose Your Role' : 'Continue'}</span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
