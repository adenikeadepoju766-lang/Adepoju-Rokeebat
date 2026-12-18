import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md';
}

export const BrandMark: React.FC<BrandMarkProps> = ({size = 'md'}) => {
  const iconClass = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${iconClass} shrink-0`}
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="var(--accent-primary)" />
        <path
          d="M20 32.5L13.4 23.4C12 21.5 11.2 19.8 11.2 17.6C11.2 12.7 15.1 8.8 20 8.8C24.9 8.8 28.8 12.7 28.8 17.6C28.8 19.8 28 21.5 26.6 23.4L20 32.5Z"
          fill="#FBF8F3"
        />
        <circle cx="20" cy="17.5" r="4.3" fill="#1E1E1E" />
        <circle cx="20" cy="17.5" r="1.6" fill="var(--accent-primary)" />
      </svg>
      <span
        className={`font-bold tracking-tight text-[var(--text-primary)] ${textClass}`}
        style={{fontFamily: 'var(--font-display)'}}
      >
        Antilost
      </span>
    </span>
  );
};
