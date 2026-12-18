import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Facebook,
  Handshake,
  Instagram,
  MapPin,
  Phone,
  Sparkles,
  Store,
  Youtube,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { acceptedCollabsForProfile } from '@/lib/collabs';
import { CollabStatusBadge, PhotoOrFallback, formatFollowers } from '@/components/ui';
import { formatPhone } from '@/lib/phone';
import { getVendorAddress } from '@/lib/address';
import { VENDOR_TYPE_LABELS, type CollabRequest, type Creator, type Vendor } from '@/lib/types';

function socialHref(value: string, platform: 'facebook' | 'youtube'): string {
  if (value.startsWith('http')) return value;
  const handle = value.replace(/^@/, '').replace(/\s+/g, '');
  if (platform === 'facebook') return `https://www.facebook.com/${handle}`;
  return `https://www.youtube.com/@${handle}`;
}

function VendorProfileCard({ vendor, fallbackName }: { vendor?: Vendor; fallbackName: string }) {
  if (!vendor) {
    return (
      <div className="rounded-2xl border border-base-700 bg-base-900/60 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-300">Local Vendor</p>
        <p className="mt-2 flex items-center gap-2 font-display text-lg font-bold text-ink-50">
          <Store size={17} className="text-brand-300" /> {fallbackName}
        </p>
      </div>
    );
  }
  const address = getVendorAddress(vendor);
  return (
    <div className="rounded-2xl border border-brand-500/25 bg-brand-500/[0.05] p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-300">
        <Store size={12} /> Local Vendor
      </p>
      <div className="mt-3 flex items-start gap-3">
        <PhotoOrFallback
          src={vendor.image}
          name={vendor.name}
          variant="store"
          className="h-16 w-16 rounded-2xl text-lg"
        />
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight text-ink-50">{vendor.name}</p>
          <p className="mt-0.5 text-xs font-semibold text-ink-300">
            {vendor.category} · {vendor.area}, {vendor.city}
          </p>
          {vendor.vendorType && (
            <p className="mt-0.5 text-[11px] text-ink-500">{VENDOR_TYPE_LABELS[vendor.vendorType]}</p>
          )}
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-400">{vendor.description}</p>
      <div className="mt-3 space-y-1.5 text-[11px] text-ink-400">
        <p className="flex items-start gap-1.5">
          <MapPin size={12} className="mt-0.5 shrink-0 text-brand-300" />
          <span className="break-words">{address.address}</span>
        </p>
        <p className="flex items-center gap-1.5">
          <Clock size={12} className="shrink-0 text-brand-300" /> {vendor.openTime}
        </p>
        {vendor.phone && (
          <p className="flex items-center gap-1.5">
            <Phone size={12} className="shrink-0 text-brand-300" /> {formatPhone(vendor.phone)}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {vendor.phone && (
          <a
            href={`tel:${vendor.phone.replace(/\s/g, '')}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-brand-400/50"
          >
            <Phone size={11} /> Call
          </a>
        )}
        {vendor.instagram && (
          <a
            href={`https://instagram.com/${vendor.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-brand-400/50"
          >
            <Instagram size={11} /> @{vendor.instagram}
          </a>
        )}
        <a
          href={address.mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-brand-400/50"
        >
          <ExternalLink size={11} /> Google Maps
        </a>
      </div>
    </div>
  );
}

function CreatorProfileCard({ creator, fallbackName }: { creator?: Creator; fallbackName: string }) {
  if (!creator) {
    return (
      <div className="rounded-2xl border border-coral-400/25 bg-coral-500/[0.05] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-coral-300">Influencer</p>
        <p className="mt-2 flex items-center gap-2 font-display text-lg font-bold text-ink-50">
          <Sparkles size={17} className="text-coral-300" /> {fallbackName}
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-coral-400/25 bg-coral-500/[0.05] p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral-300">
        <Sparkles size={12} /> Influencer
      </p>
      <div className="mt-3 flex items-start gap-3">
        <PhotoOrFallback
          src={creator.image}
          name={creator.name}
          className="h-16 w-16 rounded-2xl text-lg"
        />
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight text-ink-50">{creator.name}</p>
          <p className="mt-0.5 text-xs font-semibold text-coral-200">{creator.niche}</p>
          <p className="mt-0.5 text-[11px] text-ink-500">
            {creator.area}, Vadodara · {formatFollowers(creator.followers)} followers
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-base-900/60 px-2 py-2">
          <p className="text-xs font-bold text-ink-50">{formatFollowers(creator.followers)}</p>
          <p className="text-[10px] text-ink-500">Reach</p>
        </div>
        <div className="rounded-lg bg-base-900/60 px-2 py-2">
          <p className="text-xs font-bold text-ink-50">{creator.engagement}%</p>
          <p className="text-[10px] text-ink-500">Engagement</p>
        </div>
        <div className="rounded-lg bg-base-900/60 px-2 py-2">
          <p className="text-xs font-bold text-ink-50">{creator.collabsDone}</p>
          <p className="text-[10px] text-ink-500">Collabs</p>
        </div>
      </div>
      {creator.charges && <p className="mt-2.5 text-xs font-semibold text-accent-300">{creator.charges}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {creator.instagram && (
          <a
            href={`https://instagram.com/${creator.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-coral-400/50"
          >
            <Instagram size={11} /> @{creator.instagram}
          </a>
        )}
        {creator.facebook && (
          <a
            href={socialHref(creator.facebook, 'facebook')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-[#6ea8ff]/50"
          >
            <Facebook size={11} /> Facebook
          </a>
        )}
        {creator.youtube && (
          <a
            href={socialHref(creator.youtube, 'youtube')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 bg-base-900/60 px-2.5 py-1.5 text-[11px] font-bold text-ink-200 hover:border-coral-400/50"
          >
            <Youtube size={11} /> YouTube
          </a>
        )}
      </div>
    </div>
  );
}

function AcceptedCollabCard({
  request,
  vendor,
  creator,
  onComplete,
}: {
  request: CollabRequest;
  vendor?: Vendor;
  creator?: Creator;
  onComplete: () => void;
}) {
  const vendorName = request.fromRole === 'vendor' ? request.fromName : request.toName;
  const creatorName = request.fromRole === 'creator' ? request.fromName : request.toName;

  return (
    <article className="card overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip border border-teal-300/25 bg-teal-400/10 text-teal-200">
            <Handshake size={12} /> Matched collaboration
          </span>
          <span className="chip border border-base-600 bg-base-800 text-ink-300">{request.collabType}</span>
          {request.budgetOrOffer && (
            <span className="chip border border-accent-400/25 bg-accent-500/10 text-accent-300">
              {request.budgetOrOffer}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-500">
          <span>{request.date}</span>
          <CollabStatusBadge status={request.status} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <VendorProfileCard vendor={vendor} fallbackName={vendorName} />
        <CreatorProfileCard creator={creator} fallbackName={creatorName} />
      </div>

      <div className="mt-4 rounded-xl border border-base-700 bg-base-900/50 p-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-500">Accepted proposal</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-200">{request.message}</p>
      </div>

      {request.status === 'accepted' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300/20 bg-teal-400/[0.05] p-4">
          <div>
            <p className="text-sm font-bold text-teal-100">Collaboration in progress</p>
            <p className="mt-0.5 text-xs text-ink-400">
              End the collaboration once the work is delivered. Ratings &amp; reviews unlock only after it ends.
            </p>
          </div>
          <button
            onClick={onComplete}
            className="btn-primary !bg-teal-400 !px-4 !py-2.5 !text-xs hover:!bg-teal-300"
          >
            <CheckCircle2 size={14} /> End collaboration
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-700 bg-base-900/50 p-4">
          <p className="text-xs leading-relaxed text-ink-400">
            Collaboration ended. Rate &amp; review your partner from the Dashboard — reviews are never accepted before a
            collab is completed.
          </p>
          <span className="chip border border-brand-500/25 bg-brand-500/10 text-brand-300">
            <CheckCircle2 size={12} /> Completed
          </span>
        </div>
      )}
    </article>
  );
}

export function CollabsPage() {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);
  const requests = useApp((s) => s.requests);
  const setPage = useApp((s) => s.setPage);
  const updateRequestStatus = useApp((s) => s.updateRequestStatus);

  const myVendor =
    vendors.find((v) => v.id === currentUser?.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser?.id);
  const myCreator =
    creators.find((c) => c.id === currentUser?.creatorId) ??
    creators.find((c) => c.ownerUserId === currentUser?.id);

  const role: 'vendor' | 'creator' | null =
    currentUser?.role === 'vendor' ? 'vendor' : currentUser?.role === 'creator' ? 'creator' : null;
  const activeProfile = role === 'vendor' ? myVendor : role === 'creator' ? myCreator : undefined;

  const accepted =
    role && activeProfile
      ? acceptedCollabsForProfile(requests, role, activeProfile.id, activeProfile.name)
      : [];

  const activeCount = accepted.filter((request) => request.status === 'accepted').length;
  const completedCount = accepted.filter((request) => request.status === 'completed').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="section-label">Accepted Collaborations</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
            Your confirmed collab matches
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Only collaborations accepted by the receiving side appear here, with both matched profiles side by side.
            Pending requests stay in your Dashboard until the other side accepts — then they move here automatically.
          </p>
        </div>
        {role && activeProfile && (
          <div className="flex flex-wrap gap-2">
            <span className="chip border border-teal-300/25 bg-teal-400/10 px-3 py-2 text-teal-200">
              <CheckCircle2 size={12} /> {activeCount} active
            </span>
            <span className="chip border border-brand-400/25 bg-brand-500/10 px-3 py-2 text-brand-300">
              {completedCount} completed
            </span>
          </div>
        )}
      </div>

      {!role || !activeProfile ? (
        <div className="card mt-8 p-10 text-center">
          <Handshake size={28} className="mx-auto text-ink-500" />
          <p className="mt-4 font-semibold text-ink-50">Complete your role profile first</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
            Published vendor and influencer profiles can see accepted collaborations here.
          </p>
          <button onClick={() => setPage('dashboard')} className="btn-primary mt-5">
            Open Dashboard <ArrowRight size={15} />
          </button>
        </div>
      ) : accepted.length === 0 ? (
        <div className="card mt-8 p-10 text-center sm:p-14">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-300">
            <Handshake size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink-50">No accepted collaborations yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            Requests you send or receive are shown in your Dashboard with Accept / Reject controls. As soon as the
            receiving side accepts, the matched collaboration appears on this page with both profiles.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => setPage('dashboard')} className="btn-primary">
              Open Dashboard <ArrowRight size={15} />
            </button>
            {role === 'vendor' ? (
              <button onClick={() => setPage('creators')} className="btn-ghost">
                <Sparkles size={15} /> Browse Influencers
              </button>
            ) : (
              <button onClick={() => setPage('discover')} className="btn-ghost">
                <Store size={15} /> Browse Local Vendors
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {accepted.map((request) => {
            const vendorId = request.fromRole === 'vendor' ? request.fromId : request.toId;
            const vendorName = request.fromRole === 'vendor' ? request.fromName : request.toName;
            const creatorId = request.fromRole === 'creator' ? request.fromId : request.toId;
            const creatorName = request.fromRole === 'creator' ? request.fromName : request.toName;
            const vendor =
              vendors.find((item) => item.id === vendorId) ??
              vendors.find((item) => item.name === vendorName);
            const creator =
              creators.find((item) => item.id === creatorId) ??
              creators.find((item) => item.name === creatorName);
            return (
              <AcceptedCollabCard
                key={request.id}
                request={request}
                vendor={vendor}
                creator={creator}
                onComplete={() => updateRequestStatus(request.id, 'completed')}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
