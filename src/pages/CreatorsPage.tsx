import { useMemo, useState } from 'react';
import {
  Instagram,
  Users,
  TrendingUp,
  MapPin,
  Send,
  CheckCircle2,
  Search,
  BadgeCheck,
  Star,
  IndianRupee,
  Eye,
  X,
  Facebook,
  Youtube,
  LockKeyhole,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { CATEGORIES, ROLE_LABELS, type CollabType, type Creator } from '@/lib/types';
import { ErrorBanner, Modal, PhotoOrFallback, StarRating, formatFollowers } from '@/components/ui';

function MatchBadge({ score }: { score: number }) {
  return (
    <span className="chip border border-brand-400/40 bg-brand-500/15 text-brand-300">
      {score}% niche match
    </span>
  );
}

function CreatorCard({
  creator,
  onConnect,
  onInspect,
  match,
}: {
  creator: Creator;
  onConnect: () => void;
  onInspect: () => void;
  match?: number;
}) {
  return (
    <div className="card group overflow-hidden transition-all duration-200 hover:border-coral-400/40 hover:-translate-y-1">
      <div className="relative h-48 cursor-pointer" onClick={onInspect}>
        <PhotoOrFallback
          src={creator.image}
          name={creator.name}
          className="h-full w-full text-4xl transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-base-950/90 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {creator.metricsSelfReported && (
            <span className="chip bg-base-950/75 text-ink-300 border border-base-600 backdrop-blur-sm text-[10px]">
              Self-reported reach
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
          <div>
            <p className="flex items-center gap-1.5 font-bold text-white">
              {creator.name} <BadgeCheck size={15} className="text-brand-400" />
            </p>
            <p className="text-xs text-coral-300 font-semibold">{creator.niche}</p>
          </div>
          {match !== undefined && match >= 60 && <MatchBadge score={match} />}
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-base-800 py-2.5">
            <p className="flex items-center justify-center gap-1 text-sm font-bold text-ink-50">
              <Users size={12} className="text-brand-400" />
              {formatFollowers(creator.followers)}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">Followers</p>
          </div>
          <div className="rounded-lg bg-base-800 py-2.5">
            <p className="flex items-center justify-center gap-1 text-sm font-bold text-ink-50">
              <TrendingUp size={12} className="text-teal-300" />
              {creator.engagement}%
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">Engagement</p>
          </div>
          <div className="rounded-lg bg-base-800 py-2.5">
            <p className="flex items-center justify-center gap-1 text-sm font-bold text-ink-50">
              <Star size={12} className="fill-accent-400 text-accent-400" />
              {creator.rating ? creator.rating.toFixed(1) : creator.collabsDone}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">
              {creator.rating ? `${creator.collabsDone} collabs` : 'Collabs'}
            </p>
          </div>
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-300">
          {creator.growthPitch || creator.bio}
        </p>

        {creator.charges && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-accent-300">
            <IndianRupee size={12} /> {creator.charges}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {creator.categories.slice(0, 3).map((c) => (
            <span key={c} className="chip bg-base-800 text-ink-300">
              {c}
            </span>
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          <button onClick={onInspect} className="btn-ghost flex-1 !py-2.5 !text-xs">
            <Eye size={14} /> Profile & Reviews
          </button>
          <button onClick={onConnect} className="btn-primary flex-1 !py-2.5 !text-xs">
            <Send size={14} /> Send Request
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatorDetailModal({
  creator,
  onClose,
  onRequest,
}: {
  creator: Creator;
  onClose: () => void;
  onRequest: () => void;
}) {
  const reviews = useApp((s) => s.reviews);
  const creatorReviews = reviews.filter(
    (r) => (r.targetId ?? r.vendorId) === creator.id && r.targetType === 'creator',
  );

  return (
    <Modal open onClose={onClose} wide>
      <div className="p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <PhotoOrFallback src={creator.image} name={creator.name} className="h-20 w-20 rounded-2xl text-xl" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-coral-300">{creator.niche}</p>
              <h3 className="mt-0.5 font-display text-2xl font-semibold text-ink-50">{creator.name}</h3>
              <p className="mt-1 text-xs text-ink-500">
                @{creator.instagram} · {creator.area}, Vadodara · {creator.collabsDone} collabs completed
              </p>
              {creator.rating && (
                <div className="mt-1.5">
                  <StarRating rating={creator.rating} />
                </div>
              )}
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-500 hover:bg-base-800" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-base-800 p-4">
            <p className="text-xs text-ink-500">Followers (Self-reported)</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink-50">
              {formatFollowers(creator.followers)}
            </p>
          </div>
          <div className="rounded-xl bg-base-800 p-4">
            <p className="text-xs text-ink-500">Avg. Views / Engagement</p>
            <p className="mt-1 text-sm font-bold text-ink-50">
              {creator.avgViews || `${creator.engagement}% eng.`}
            </p>
          </div>
          <div className="rounded-xl bg-base-800 p-4">
            <p className="text-xs text-ink-500">Charges & Models</p>
            <p className="mt-1 text-sm font-bold text-accent-300">{creator.charges || 'Negotiable'}</p>
          </div>
        </div>

        <div className="rounded-xl border border-brand-500/25 bg-brand-500/5 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-300">
            How {creator.name.split(' ')[0]} grows local vendor businesses
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-100">{creator.growthPitch || creator.bio}</p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Vendor Reviews ({creatorReviews.length})
          </p>
          <div className="mt-3 space-y-2.5">
            {creatorReviews.length === 0 ? (
              <p className="text-sm text-ink-500">No vendor collaboration reviews yet.</p>
            ) : (
              creatorReviews.map((r) => (
                <div key={r.id} className="rounded-xl bg-base-800/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-ink-50">{r.author}</p>
                    <StarRating rating={r.rating} size={12} />
                  </div>
                  <p className="mt-1 text-sm text-ink-300">{r.text}</p>
                  <p className="mt-1 text-xs text-ink-500">{r.date}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={onRequest} className="btn-primary flex-1">
            <Send size={15} /> Send Collaboration Request
          </button>
          <a
            href={`https://instagram.com/${creator.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost"
          >
            <Instagram size={15} /> Open @{creator.instagram}
          </a>
          {creator.facebook && (
            <a
              href={
                creator.facebook.startsWith('http')
                  ? creator.facebook
                  : `https://www.facebook.com/${creator.facebook.replace(/^@/, '').replace(/\s+/g, '')}`
              }
              target="_blank"
              rel="noreferrer"
              className="btn-ghost"
            >
              <Facebook size={15} /> Facebook
            </a>
          )}
          {creator.youtube && (
            <a
              href={
                creator.youtube.startsWith('http')
                  ? creator.youtube
                  : `https://www.youtube.com/${creator.youtube.startsWith('@') ? creator.youtube : `@${creator.youtube.replace(/^@/, '').replace(/\s+/g, '')}`}`
              }
              target="_blank"
              rel="noreferrer"
              className="btn-ghost"
            >
              <Youtube size={15} /> YouTube
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}

function ConnectModal({ creator, onClose }: { creator: Creator; onClose: () => void }) {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const addRequest = useApp((s) => s.addRequest);
  const setPage = useApp((s) => s.setPage);

  const myVendor =
    vendors.find((v) => v.id === currentUser?.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser?.id);
  const isSelf = Boolean(currentUser && currentUser.creatorId === creator.id);
  const canSend = Boolean(currentUser && currentUser.role === 'vendor' && myVendor);

  const [collabType, setCollabType] = useState<CollabType>(creator.collabTypes?.[0] ?? 'Barter');
  const [offer, setOffer] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState(
    `Hi ${creator.name.split(' ')[0]}, I run ${myVendor?.name ?? 'a local business'} in ${myVendor?.area ?? 'Vadodara'} and would love to collaborate with you.`,
  );

  const send = () => {
    setError(null);
    if (!currentUser || !canSend || !myVendor) {
      setError('Only registered Local Vendors with a completed business profile can send collaboration requests.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Add a short proposal message so the creator knows what you need.');
      return;
    }

    addRequest({
      postId: 'direct',
      direction: 'vendor_to_creator',
      fromId: myVendor.id,
      fromName: myVendor.name,
      fromRole: 'vendor',
      toId: creator.id,
      toName: creator.name,
      toRole: 'creator',
      collabType,
      budgetOrOffer: offer.trim() || undefined,
      message: message.trim(),
    });
    setSent(true);
  };

  return (
    <Modal open onClose={onClose}>
      <div className="p-6 sm:p-8">
        {sent ? (
          <div className="py-6 text-center">
            <CheckCircle2 size={44} className="mx-auto text-brand-400" />
            <h3 className="mt-4 font-display text-2xl font-semibold text-ink-50">Collaboration request sent</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
              {creator.name} can now Accept or Reject this request in their Creator Dashboard. Once completed, both of you can rate each other.
            </p>
            <button onClick={onClose} className="btn-primary mt-6">
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <PhotoOrFallback src={creator.image} name={creator.name} className="h-16 w-16 rounded-2xl text-lg" />
              <div>
                <h3 className="font-display text-xl font-semibold text-ink-50">Collaborate with {creator.name}</h3>
                <p className="text-xs text-ink-500">
                  {formatFollowers(creator.followers)} followers · {creator.niche} · {creator.area}
                </p>
                {creator.charges && <p className="mt-0.5 text-xs font-semibold text-accent-300">{creator.charges}</p>}
              </div>
            </div>
            {isSelf ? (
              <div className="mt-5 rounded-2xl border border-teal-300/20 bg-teal-400/[0.06] p-4 text-sm leading-relaxed text-teal-100">
                This is your own influencer profile. Vendors will send collaboration requests to you — track them in your
                Dashboard.
              </div>
            ) : !canSend ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-brand-500/25 bg-brand-500/[0.06] p-4 text-xs leading-relaxed text-brand-100">
                  <p className="text-sm font-bold text-ink-50">Vendor account required</p>
                  <p className="mt-1">
                    You&apos;re signed in as {currentUser ? ROLE_LABELS[currentUser.role] : 'a guest'}. Only registered
                    Local Vendors with a completed business profile can send collaboration requests. Each mobile number
                    keeps one role, so register a separate vendor number to collaborate as a business.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      onClose();
                      setPage(currentUser?.role === 'vendor' && !currentUser.vendorId ? 'onboarding' : 'dashboard');
                    }}
                    className="btn-primary flex-1"
                  >
                    Go to my dashboard
                  </button>
                  <button onClick={onClose} className="btn-ghost">
                    Close
                  </button>
                </div>
              </div>
            ) : (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Collab type</label>
                  <select
                    className="input mt-1.5"
                    value={collabType}
                    onChange={(e) => setCollabType(e.target.value as CollabType)}
                  >
                    <option value="Barter">Barter</option>
                    <option value="Paid">Paid</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Your offer / budget</label>
                  <input
                    className="input mt-1.5"
                    value={offer}
                    onChange={(e) => setOffer(e.target.value)}
                    placeholder="e.g. ₹1,500 or Gift box"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-ink-500">Proposal message</label>
                <textarea
                  className="input mt-1.5 min-h-28"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                />
                <p className="mt-2 text-xs text-ink-500">
                  Sending as <strong className="font-bold text-ink-300">{myVendor?.name}</strong> · CollabLocal takes 0%
                  commission on creator–vendor deals.
                </p>
              </div>
              {error && <ErrorBanner message={error} />}
              <div className="flex gap-3">
                <button onClick={send} className="btn-primary flex-1">
                  <Send size={15} /> Send request
                </button>
                <button onClick={onClose} className="btn-ghost">
                  Cancel
                </button>
              </div>
            </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

export function CreatorsPage() {
  const creators = useApp((s) => s.creators);
  const vendors = useApp((s) => s.vendors);
  const currentUser = useApp((s) => s.currentUser());
  const setPage = useApp((s) => s.setPage);

  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Creator | null>(null);
  const [inspecting, setInspecting] = useState<Creator | null>(null);

  const myBusiness =
    vendors.find((v) => v.id === currentUser?.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser?.id);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return creators.filter((c) => {
      if (category !== 'All' && !c.categories.includes(category)) return false;
      if (
        q &&
        !`${c.name} ${c.niche} ${c.bio} ${c.growthPitch ?? ''} ${c.instagram}`.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [creators, category, query]);

  // Strict role window: only Local Vendors discover influencers and send requests.
  if (currentUser?.role !== 'vendor') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 animate-fade-in">
        <div className="card p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-500/15 text-coral-300">
            <LockKeyhole size={22} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-50">Influencer directory is for Local Vendors</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            Your role window does not include other influencers. Local Vendors browse influencers to send collaboration
            requests; as an influencer you receive those requests in your Dashboard.
          </p>
          <button onClick={() => setPage('dashboard')} className="btn-primary mt-6">
            <ArrowLeft size={15} /> Back to my dashboard
          </button>
        </div>
      </div>
    );
  }

  const matchScore = (c: Creator) => {
    if (!myBusiness) return 50;
    const shared = c.categories.filter((x) => x === myBusiness.category).length;
    return Math.min(98, 55 + shared * 40 + (c.area === myBusiness.area ? 3 : 0));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Creators & Influencers</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50 sm:text-4xl">
            Local voices, ready to collaborate
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-500">
            Inspect each creator&apos;s Instagram, Facebook &amp; YouTube presence, reach, growth plan and charges — then send a direct collaboration request.
          </p>
        </div>
      </div>

      <div className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
          <input
            className="input pl-10"
            placeholder="Search creators by name, niche (food, wedding, fashion) or @handle..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          {['All', ...CATEGORIES.slice(0, 6)].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`chip shrink-0 border transition-colors ${
                category === c
                  ? 'border-coral-400 bg-coral-500/15 text-coral-300'
                  : 'border-base-600 bg-base-800 text-ink-300 hover:border-coral-500/40'
              }`}
            >
              {c === 'All' ? 'All niches' : c}
            </button>
          ))}
        </div>
      </div>

      {myBusiness && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-teal-300/20 bg-teal-400/5 px-4 py-3 text-sm text-teal-200">
          <MapPin size={15} />
          Niche match scores shown relative to: <strong className="font-bold">{myBusiness.name}</strong> ({myBusiness.category})
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <CreatorCard
            key={c.id}
            creator={c}
            match={matchScore(c)}
            onInspect={() => setInspecting(c)}
            onConnect={() => setSelected(c)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="card mt-8 p-12 text-center">
          <Users size={28} className="mx-auto text-ink-500" />
          <p className="mt-4 font-semibold text-ink-50">No creators match your search</p>
        </div>
      )}

      {inspecting && (
        <CreatorDetailModal
          creator={inspecting}
          onClose={() => setInspecting(null)}
          onRequest={() => {
            setSelected(inspecting);
            setInspecting(null);
          }}
        />
      )}

      {selected && <ConnectModal creator={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
