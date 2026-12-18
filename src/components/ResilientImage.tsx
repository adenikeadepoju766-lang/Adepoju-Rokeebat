import React, {useState} from 'react';
import {ImageOff, Eye} from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  sizeKb?: number;
  lowDataMode?: boolean;
  className?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  sizeKb = 38,
  lowDataMode = false,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const showPlaceholderForDataSaver = lowDataMode && !revealed;

  if (showPlaceholderForDataSaver) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center bg-[var(--bg-surface)] px-6 text-center ${className}`}
      >
        <p className="text-sm font-semibold text-[var(--text-primary)]">Low-Data Preview Paused</p>
        <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-[24ch]">
          Compressed local landmark photo ({sizeKb} KB)
        </p>
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-3 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--btn-neutral-bg)] text-[var(--text-on-dark)] text-xs font-semibold hover:bg-[var(--btn-neutral-hover)] transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
          <span>Load photo ({sizeKb} KB)</span>
        </button>
      </div>
    );
  }

  if (hasError) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center bg-[var(--bg-surface)] px-6 text-center ${className}`}
      >
        <ImageOff className="w-7 h-7 text-[var(--text-secondary)] mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-[var(--text-primary)] line-clamp-2 max-w-[28ch]">
          {alt}
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">Cached visual cue unavailable</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
