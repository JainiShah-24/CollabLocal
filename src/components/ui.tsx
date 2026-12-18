import { Star, MapPin, BadgeCheck, Crown, ShieldAlert, ShieldCheck, Phone, Store } from 'lucide-react';
import { CATEGORY_EMOJI, type CollabStatus, type VerificationLevel } from '@/lib/types';

export function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={
            i <= Math.round(rating) ? 'fill-accent-400 text-accent-400' : 'text-base-600'
          }
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-ink-300">{rating > 0 ? rating.toFixed(1) : 'New'}</span>
    </span>
  );
}

export function CategoryPill({ category }: { category: string }) {
  return (
    <span className="chip bg-brand-500/10 text-brand-300 border border-brand-500/20">
      <span>{CATEGORY_EMOJI[category] ?? '🏪'}</span>
      {category}
    </span>
  );
}

export function VerifiedBadge({ plus }: { plus?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      {plus && <Crown size={13} className="text-accent-400" aria-label="Plus vendor" />}
      <BadgeCheck size={15} className="text-brand-400" aria-label="Verified" />
    </span>
  );
}

export function VerificationPill({ level }: { level?: VerificationLevel }) {
  if (level === 'location_checked') {
    return (
      <span className="chip bg-brand-500/15 text-brand-300 border border-brand-500/30">
        <ShieldCheck size={11} /> Location checked
      </span>
    );
  }
  if (level === 'phone_verified') {
    return (
      <span className="chip bg-teal-400/15 text-teal-200 border border-teal-300/30">
        <Phone size={11} /> Phone verified
      </span>
    );
  }
  return (
    <span className="chip bg-base-800 text-ink-500 border border-base-600">
      <ShieldAlert size={11} /> Not yet verified
    </span>
  );
}

const STATUS_MAP: Record<CollabStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-accent-500/15 text-accent-300 border-accent-400/30' },
  accepted: { label: 'Accepted', cls: 'bg-teal-400/15 text-teal-200 border-teal-300/30' },
  rejected: { label: 'Rejected', cls: 'bg-coral-500/15 text-coral-300 border-coral-400/30' },
  completed: { label: 'Collab Done', cls: 'bg-brand-500/15 text-brand-300 border-brand-400/30' },
};

export function CollabStatusBadge({ status }: { status: CollabStatus }) {
  const { label, cls } = STATUS_MAP[status];
  return <span className={`chip border ${cls}`}>{label}</span>;
}

export function LocationLine({ area, city }: { area: string; city?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink-500">
      <MapPin size={12} />
      {area}
      {city ? `, ${city}` : ''}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-base-950/80 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative card w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-2xl animate-fade-up`}
      >
        {children}
      </div>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-coral-500/30 bg-coral-500/10 px-4 py-3 text-sm text-coral-300">
      {message}
    </div>
  );
}

export function formatFollowers(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  if (digits.length < 10) return '••••••••••';
  return `+91 ${digits.slice(0, 2)}••• ••${digits.slice(8)}`;
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'CL';
}

/**
 * Renders a profile/business photo with a graceful gradient fallback when the
 * member removes their photo. Pass the shape + size via className.
 */
export function PhotoOrFallback({
  src,
  name,
  className = '',
  alt,
  variant = 'initials',
}: {
  src?: string;
  name: string;
  className?: string;
  alt?: string;
  variant?: 'initials' | 'store';
}) {
  if (src) {
    return <img src={src} alt={alt ?? name} className={`${className} object-cover`} loading="lazy" />;
  }
  return (
    <span
      role="img"
      aria-label={alt ?? `${name} placeholder`}
      className={`${className} inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-500/35 via-base-700 to-coral-500/25 font-display font-bold text-ink-50`}
    >
      {variant === 'store' ? <Store size={22} /> : initialsOf(name)}
    </span>
  );
}
