import { useId } from 'react';

export function LogoMark({ size = 38, className = '' }: { size?: number; className?: string }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const gradientId = `collablocal-mark-${safeId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_8px_20px_rgba(249,96,28,0.34)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9A4D" />
          <stop offset="0.55" stopColor="#F9601C" />
          <stop offset="1" stopColor="#D83A2E" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="15" fill={`url(#${gradientId})`} />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="14.25" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
      {/* Interlocking C + L monogram: collaboration, rooted locally */}
      <path
        d="M32 16A11.5 11.5 0 1 0 32 32"
        stroke="#FFF6E4"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M25.5 21.5V33.5H35.5"
        stroke="#FFE07A"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38.5 7.2l1.1 2.6 2.6 1.1-2.6 1.1-1.1 2.6-1.1-2.6-2.6-1.1 2.6-1.1 1.1-2.6Z"
        fill="#69E8C9"
      />
    </svg>
  );
}

export function Logo({
  size = 38,
  showTagline = false,
  className = '',
}: {
  size?: number;
  showTagline?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className="flex flex-col items-start leading-none">
        <span className="font-display text-[1.42rem] font-extrabold tracking-[-0.045em] text-ink-50">
          CollabLocal<span className="text-brand-400">.</span>
        </span>
        {showTagline && (
          <span className="mt-1.5 hidden text-[10px] font-bold uppercase tracking-[0.2em] text-ink-500 sm:block">
            Your neighbourhood, connected
          </span>
        )}
      </span>
    </span>
  );
}
