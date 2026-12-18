import { useState } from 'react';
import {
  Eye,
  MessageCircle,
  Handshake,
  TrendingUp,
  Star,
  Sparkles,
  ArrowUpRight,
  Crown,
  Check,
  X,
  CheckCircle2,
  Phone,
  Bookmark,
  Tag,
  Plus,
  Instagram,
  Send,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Navigation,
  Store,
  UserRound,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { ROLE_LABELS, type CollabRequest, type UserRole } from '@/lib/types';
import { CollabStatusBadge, ErrorBanner, Modal, PhotoOrFallback } from '@/components/ui';
import { formatPhone } from '@/lib/phone';
import { getVendorAddress } from '@/lib/address';

const VIEWS_WEEK = [42, 58, 51, 74, 88, 65, 96];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data);
  return (
    <div className="flex h-24 items-end gap-1.5">
      {data.map((v, i) => (
        <div key={i} className="group relative flex-1">
          <div
            className="w-full rounded-t-md bg-gradient-to-t from-brand-600/50 to-brand-400 transition-all duration-300 group-hover:from-brand-500/70 group-hover:to-brand-300"
            style={{ height: `${(v / max) * 96}px` }}
          />
          <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-base-700 px-1.5 py-0.5 text-[10px] font-bold text-ink-50 opacity-0 transition-opacity group-hover:opacity-100">
            {v}
          </span>
        </div>
      ))}
    </div>
  );
}

function MutualReviewModal({
  request,
  reviewerRole,
  reviewerName,
  onClose,
}: {
  request: CollabRequest;
  reviewerRole: 'vendor' | 'creator';
  reviewerName: string;
  onClose: () => void;
}) {
  const addReview = useApp((s) => s.addReview);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const targetIsVendor = reviewerRole === 'creator';
  const targetId = request.fromRole === (targetIsVendor ? 'vendor' : 'creator') ? request.fromId : request.toId;
  const targetName = request.fromRole === (targetIsVendor ? 'vendor' : 'creator') ? request.fromName : request.toName;

  const submit = () => {
    if (!text.trim()) return;
    const result = addReview({
      vendorId: targetId,
      targetId,
      targetType: targetIsVendor ? 'vendor' : 'creator',
      author: reviewerName,
      authorRole: reviewerRole,
      rating,
      text: text.trim(),
      collabId: request.id,
    });
    if (!result.ok) {
      setError(result.error ?? 'Could not submit this review.');
      return;
    }
    onClose();
  };

  return (
    <Modal open onClose={onClose}>
      <div className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold text-ink-50">
            Rate & review {targetName}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-500 hover:bg-base-800" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-ink-500">
          Your review is tied to this completed collaboration and helps build neighbourhood trust.
        </p>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} onClick={() => setRating(i)} aria-label={`${i} stars`}>
              <Star size={26} className={i <= rating ? 'fill-accent-400 text-accent-400' : 'text-base-600'} />
            </button>
          ))}
        </div>
        <textarea
          className="input min-h-28"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`How was collaborating with ${targetName}? (punctuality, quality, reach, communication)`}
        />
        {error && <ErrorBanner message={error} />}
        <div className="flex gap-3">
          <button onClick={submit} disabled={!text.trim()} className="btn-primary flex-1 disabled:opacity-40">
            <CheckCircle2 size={15} /> Submit Review
          </button>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
        </div>
      </div>
    </Modal>
  );
}

function RequestCard({
  req,
  isIncoming,
  viewerRole,
  onAccept,
  onReject,
  onComplete,
  onRate,
}: {
  req: CollabRequest;
  isIncoming: boolean;
  viewerRole: 'vendor' | 'creator';
  onAccept: () => void;
  onReject: () => void;
  onComplete: () => void;
  onRate: () => void;
}) {
  const alreadyReviewed = viewerRole === 'vendor' ? req.vendorReviewed : req.creatorReviewed;

  return (
    <div className="rounded-xl border border-base-600 bg-base-800/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-ink-50">
            {isIncoming ? `From: ${req.fromName}` : `To: ${req.toName}`}
            <span className="ml-2 text-xs font-medium text-ink-500 capitalize">
              ({isIncoming ? req.fromRole : req.toRole})
            </span>
          </p>
          <p className="text-xs text-ink-500">
            {req.collabType} {req.budgetOrOffer ? `· ${req.budgetOrOffer}` : ''} · {req.date}
          </p>
        </div>
        <CollabStatusBadge status={req.status} />
      </div>

      <p className="text-sm leading-relaxed text-ink-300">{req.message}</p>

      <div className="flex flex-wrap gap-2 pt-1">
        {isIncoming && req.status === 'pending' && (
          <>
            <button onClick={onAccept} className="btn-primary !px-3.5 !py-2 !text-xs">
              <Check size={14} /> Accept
            </button>
            <button onClick={onReject} className="btn-ghost !border-coral-500/40 !text-coral-300 !px-3.5 !py-2 !text-xs">
              <X size={14} /> Reject
            </button>
          </>
        )}
        {req.status === 'accepted' && (
          <button onClick={onComplete} className="btn-primary !bg-teal-400 hover:!bg-teal-300 !px-3.5 !py-2 !text-xs">
            <CheckCircle2 size={14} /> End Collaboration
          </button>
        )}
        {req.status === 'completed' && !alreadyReviewed && (
          <button onClick={onRate} className="btn-primary !bg-accent-400 hover:!bg-accent-300 !px-3.5 !py-2 !text-xs">
            <Star size={14} /> Give Rating & Review
          </button>
        )}
        {req.status === 'completed' && alreadyReviewed && (
          <span className="chip bg-brand-500/10 text-brand-300 border border-brand-500/25">
            <CheckCircle2 size={12} /> Review submitted
          </span>
        )}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);
  const requests = useApp((s) => s.requests);
  const reviews = useApp((s) => s.reviews);
  const setPage = useApp((s) => s.setPage);
  const updateRequestStatus = useApp((s) => s.updateRequestStatus);
  const addVendorOffer = useApp((s) => s.addVendorOffer);
  const activateConsumerPass = useApp((s) => s.activateConsumerPass);

  const [reviewingReq, setReviewingReq] = useState<CollabRequest | null>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDetail, setOfferDetail] = useState('');
  const [reqFilter, setReqFilter] = useState<'incoming' | 'outgoing'>('incoming');

  const role: UserRole = currentUser?.role ?? 'consumer';

  // Active Vendor or Creator record — strictly the signed-in member's own record.
  const myVendor =
    vendors.find((v) => v.id === currentUser?.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser?.id);

  const myCreator =
    creators.find((c) => c.id === currentUser?.creatorId) ??
    creators.find((c) => c.ownerUserId === currentUser?.id);

  const AccountBar = (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-700 bg-base-900/90 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-300">
        <span className="chip border border-teal-300/25 bg-teal-400/10 text-teal-200">
          <ShieldCheck size={12} /> OTP verified
        </span>
        <span>
          Signed in as <strong className="text-ink-50">{currentUser?.name ?? 'CollabLocal member'}</strong>
        </span>
        <span className="chip bg-brand-500/15 uppercase text-brand-300">{ROLE_LABELS[role]}</span>
        {currentUser?.phone && <span className="text-[11px] font-semibold text-ink-500">{formatPhone(currentUser.phone)}</span>}
      </div>
      <span className="text-[11px] font-semibold text-ink-500">One mobile number · one registered role</span>
    </div>
  );

  // ---------------- CONSUMER DASHBOARD ----------------
  if (role === 'consumer') {
    const unlockedVendors = vendors.filter((v) => currentUser?.unlockedVendorIds.includes(v.id));
    const savedVendors = vendors.filter((v) => currentUser?.savedVendorIds.includes(v.id));

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-fade-in">
        {AccountBar}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="section-label">Customer Dashboard</p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50">
              Hello, {currentUser?.name ?? 'Explorer'}
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Locality: {currentUser?.area ?? 'Vadodara'} · Direct phone access to local shops, street carts & urgent services
            </p>
          </div>
          {currentUser?.consumerPass ? (
            <span className="chip border border-brand-400/40 bg-brand-500/15 px-4 py-2 text-brand-300">
              <Crown size={14} /> Consumer Discovery Pass Active (Unlimited Contacts)
            </span>
          ) : (
            <button onClick={activateConsumerPass} className="btn-primary">
              <Crown size={16} /> Activate Customer Pass · ₹29/mo
            </button>
          )}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold text-ink-50">
              <Phone size={17} className="text-brand-400" /> Unlocked Local Contacts ({unlockedVendors.length})
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              Direct phone numbers unlocked for calls & WhatsApp — zero commission.
            </p>
            <div className="mt-4 space-y-3">
              {unlockedVendors.length === 0 ? (
                <div className="rounded-xl border border-dashed border-base-600 p-6 text-center">
                  <p className="text-sm text-ink-500">No unlocked vendor contacts yet.</p>
                  <button onClick={() => setPage('discover')} className="btn-primary mt-3 !py-2 !text-xs">
                    Browse Local Vendors
                  </button>
                </div>
              ) : (
                unlockedVendors.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl bg-base-800/70 p-4">
                    <div>
                      <p className="text-sm font-bold text-ink-50">{v.name}</p>
                      <p className="text-xs text-ink-500">
                        {v.category} · {v.area} · {v.landmark}
                      </p>
                    </div>
                    <a href={`tel:${v.phone.replace(/\s/g, '')}`} className="btn-primary !px-3.5 !py-2 !text-xs">
                      <Phone size={13} /> {v.phone}
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold text-ink-50">
              <Bookmark size={17} className="text-accent-400" /> Saved Neighbourhood Businesses ({savedVendors.length})
            </h2>
            <p className="mt-1 text-xs text-ink-500">Quick access for daily essentials, urgent repairs & events.</p>
            <div className="mt-4 space-y-3">
              {savedVendors.length === 0 ? (
                <div className="rounded-xl border border-dashed border-base-600 p-6 text-center">
                  <p className="text-sm text-ink-500">Tap the bookmark icon on any vendor to save them here.</p>
                </div>
              ) : (
                savedVendors.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl bg-base-800/70 p-4">
                    <div className="flex items-center gap-3">
                      <PhotoOrFallback src={v.image} name={v.name} variant="store" className="h-12 w-12 rounded-lg text-sm" />
                      <div>
                        <p className="text-sm font-bold text-ink-50">{v.name}</p>
                        <p className="text-xs text-ink-500">{v.area} · {v.openTime}</p>
                      </div>
                    </div>
                    <button onClick={() => setPage('discover')} className="btn-ghost !px-3 !py-1.5 !text-xs">
                      View
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- CREATOR DASHBOARD ----------------
  if (role === 'creator') {
    if (!myCreator) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-in">
          {AccountBar}
          <div className="card p-8 text-center">
            <Sparkles size={28} className="mx-auto text-coral-300" />
            <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Complete your influencer registration</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
              Your mobile number is OTP-verified. Publish your creator profile to unlock your dashboard, receive collab
              requests and appear in the Local Vendor influencer directory.
            </p>
            <button onClick={() => setPage('onboarding')} className="btn-primary mt-6">
              Complete creator form
            </button>
          </div>
        </div>
      );
    }
    const incoming = requests.filter(
      (r) => r.toRole === 'creator' && (r.toId === myCreator.id || r.toName === myCreator.name),
    );
    const outgoing = requests.filter(
      (r) => r.fromRole === 'creator' && (r.fromId === myCreator.id || r.fromName === myCreator.name),
    );
    const shownRequests = reqFilter === 'incoming' ? incoming : outgoing;

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-fade-in">
        {AccountBar}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PhotoOrFallback src={myCreator.image} name={myCreator.name} className="h-16 w-16 rounded-2xl text-lg" />
            <div>
              <p className="section-label text-coral-300">Creator & Influencer Dashboard</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-ink-50">{myCreator.name}</h1>
              <p className="text-sm text-ink-500">
                @{myCreator.instagram} · {myCreator.niche} · {myCreator.area}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setPage('discover')} className="btn-primary !bg-coral-400 hover:!bg-coral-300">
              <Send size={15} /> Find Local Vendors to Collab
            </button>
            <button onClick={() => setPage('profile')} className="btn-ghost">
              <UserRound size={15} /> Edit Profile
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: TrendingUp, label: 'Reach (Self-reported)', value: `${(myCreator.followers / 1000).toFixed(1)}k`, sub: myCreator.avgViews ?? `${myCreator.engagement}% eng.` },
            { icon: Handshake, label: 'Incoming Requests', value: String(incoming.length), sub: `${incoming.filter((x) => x.status === 'pending').length} pending approval` },
            { icon: Send, label: 'Sent to Vendors', value: String(outgoing.length), sub: `${outgoing.filter((x) => x.status === 'accepted').length} active collabs` },
            { icon: Star, label: 'Collabs Done', value: String(myCreator.collabsDone), sub: myCreator.rating ? `${myCreator.rating.toFixed(1)}★ mutual rating` : 'Ready for reviews' },
          ].map(({ icon: Icon, label, value, sub }) => (
            <div key={label} className="card p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-500/10 text-coral-300">
                <Icon size={18} />
              </span>
              <p className="mt-4 font-display text-3xl font-semibold text-ink-50">{value}</p>
              <p className="text-xs font-semibold text-ink-300">{label}</p>
              <p className="mt-1 text-[11px] text-ink-500">{sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-ink-50">Collaboration Requests (Accept / Reject / End Collab)</h2>
              <div className="flex rounded-lg bg-base-800 p-1">
                <button
                  onClick={() => setReqFilter('incoming')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                    reqFilter === 'incoming' ? 'bg-coral-400 text-base-950' : 'text-ink-300'
                  }`}
                >
                  Incoming ({incoming.length})
                </button>
                <button
                  onClick={() => setReqFilter('outgoing')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                    reqFilter === 'outgoing' ? 'bg-coral-400 text-base-950' : 'text-ink-300'
                  }`}
                >
                  Sent by Me ({outgoing.length})
                </button>
              </div>
            </div>

            {shownRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-base-600 p-8 text-center">
                <Handshake size={24} className="mx-auto text-ink-500" />
                <p className="mt-2 text-sm text-ink-500">
                  {reqFilter === 'incoming'
                    ? 'No incoming requests from vendors yet.'
                    : 'No outgoing requests yet — browse local vendors on Discover and send a collab request!'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {shownRequests.map((req) => (
                  <RequestCard
                    key={req.id}
                    req={req}
                    isIncoming={reqFilter === 'incoming'}
                    viewerRole="creator"
                    onAccept={() => updateRequestStatus(req.id, 'accepted')}
                    onReject={() => updateRequestStatus(req.id, 'rejected')}
                    onComplete={() => updateRequestStatus(req.id, 'completed')}
                    onRate={() => setReviewingReq(req)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="card p-6 space-y-4">
            <h3 className="flex items-center gap-2 font-semibold text-ink-50">
              <Instagram size={16} className="text-coral-300" /> Your Creator Card
            </h3>
            <div className="rounded-xl bg-base-800/70 p-4 space-y-2 text-xs">
              <p className="font-bold text-ink-100">How you help vendors grow:</p>
              <p className="text-ink-300 leading-relaxed">{myCreator.growthPitch || myCreator.bio}</p>
              <p className="pt-2 font-bold text-accent-300">Charges: {myCreator.charges || 'Open'}</p>
            </div>
            <button onClick={() => setPage('collabs')} className="btn-primary w-full !py-2.5 !text-xs">
              <Handshake size={14} /> View Accepted Collabs
            </button>
            <button onClick={() => setPage('profile')} className="btn-ghost w-full !py-2.5 !text-xs">
              <UserRound size={14} /> Edit Profile &amp; Photo
            </button>
          </div>
        </div>

        {reviewingReq && (
          <MutualReviewModal
            request={reviewingReq}
            reviewerRole="creator"
            reviewerName={`${myCreator.name} (@${myCreator.instagram})`}
            onClose={() => setReviewingReq(null)}
          />
        )}
      </div>
    );
  }

  // ---------------- VENDOR DASHBOARD ----------------
  if (!myVendor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-in">
        {AccountBar}
        <div className="card p-8 text-center">
          <Store size={28} className="mx-auto text-brand-300" />
          <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Finish your vendor registration</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            Your mobile number is OTP-verified. Add your business details and Google Maps address to publish your listing
            and unlock your vendor dashboard.
          </p>
          <button onClick={() => setPage('onboarding')} className="btn-primary mt-6">
            Complete vendor form
          </button>
        </div>
      </div>
    );
  }
  const vendorAddress = getVendorAddress(myVendor);
  const incomingVendorReqs = requests.filter(
    (r) => r.toRole === 'vendor' && (r.toId === myVendor.id || r.toName === myVendor.name),
  );
  const outgoingVendorReqs = requests.filter(
    (r) => r.fromRole === 'vendor' && (r.fromId === myVendor.id || r.fromName === myVendor.name),
  );
  const shownVendorReqs = reqFilter === 'incoming' ? incomingVendorReqs : outgoingVendorReqs;
  const myVendorReviews = reviews.filter(
    (r) => (r.targetId ?? r.vendorId) === myVendor.id && (r.targetType ?? 'vendor') === 'vendor',
  );

  const handleAddOffer = () => {
    if (!offerTitle.trim()) return;
    addVendorOffer(myVendor.id, {
      title: offerTitle.trim(),
      detail: offerDetail.trim() || 'Direct walk-in / phone call offer',
    });
    setOfferTitle('');
    setOfferDetail('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-fade-in">
      {AccountBar}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">Local Vendor Dashboard</p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-semibold text-ink-50">
            {myVendor.name}
            {myVendor.plus && <Crown size={22} className="text-accent-400" />}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {myVendor.category} · {myVendor.area}, Vadodara
          </p>
          <p className="mt-1.5 flex max-w-2xl items-start gap-1.5 text-xs leading-relaxed text-ink-400">
            <MapPin size={13} className="mt-0.5 shrink-0 text-brand-300" />
            <span>{vendorAddress.address}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => setPage('creators')} className="btn-primary">
            <Sparkles size={16} /> Send Collab Request to Influencers
          </button>
          <button onClick={() => setPage('profile')} className="btn-ghost">
            <UserRound size={15} /> Edit Profile
          </button>
          <a href={vendorAddress.mapsUrl} target="_blank" rel="noreferrer" className="btn-ghost !border-teal-300/35 !text-teal-200">
            <Navigation size={15} /> Google Maps <ExternalLink size={12} />
          </a>
          <button onClick={() => setPage('pricing')} className="btn-ghost !border-accent-400/40 !text-accent-200">
            <Crown size={15} /> {myVendor.plus ? 'Vendor Plus Active' : 'Boost Reach (₹99/mo)'}
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Eye, label: 'Profile views', value: '474', delta: '+18% vs last week' },
          { icon: MessageCircle, label: 'Contact unlocks / calls', value: '63', delta: 'Direct leads' },
          { icon: Handshake, label: 'Collab requests', value: String(incomingVendorReqs.length + outgoingVendorReqs.length), delta: `${incomingVendorReqs.filter((r) => r.status === 'pending').length} pending action` },
          { icon: Star, label: 'Avg. rating', value: myVendor.rating > 0 ? myVendor.rating.toFixed(1) : 'New', delta: `${myVendorReviews.length || myVendor.reviews} reviews` },
        ].map(({ icon: Icon, label, value, delta }) => (
          <div key={label} className="card p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-300">
                <Icon size={18} />
              </span>
              <span className="flex items-center gap-0.5 text-xs font-bold text-brand-400">
                <ArrowUpRight size={12} /> live
              </span>
            </div>
            <p className="mt-4 font-display text-3xl font-semibold text-ink-50">{value}</p>
            <p className="text-xs font-semibold text-ink-300">{label}</p>
            <p className="mt-1 text-[11px] text-ink-500">{delta}</p>
          </div>
        ))}
      </div>

      {/* Two-way Collaborations + Add Local Offer */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-ink-50">Creator Collaborations</h2>
              <p className="text-xs text-ink-500">Accept or reject incoming requests, end ongoing collabs, and give mutual reviews only after a collab is completed.</p>
            </div>
            <div className="flex rounded-lg bg-base-800 p-1">
              <button
                onClick={() => setReqFilter('incoming')}
                className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                  reqFilter === 'incoming' ? 'bg-brand-500 text-base-950' : 'text-ink-300'
                }`}
              >
                From Creators ({incomingVendorReqs.length})
              </button>
              <button
                onClick={() => setReqFilter('outgoing')}
                className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                  reqFilter === 'outgoing' ? 'bg-brand-500 text-base-950' : 'text-ink-300'
                }`}
              >
                Sent by Me ({outgoingVendorReqs.length})
              </button>
            </div>
          </div>

          {shownVendorReqs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-600 p-8 text-center">
              <Handshake size={24} className="mx-auto text-ink-500" />
              <p className="mt-2 text-sm text-ink-500">
                {reqFilter === 'incoming'
                  ? 'No incoming requests from creators yet.'
                  : 'You have not sent requests to creators yet. Browse Creators to send one!'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {shownVendorReqs.map((req) => (
                <RequestCard
                  key={req.id}
                  req={req}
                  isIncoming={reqFilter === 'incoming'}
                  viewerRole="vendor"
                  onAccept={() => updateRequestStatus(req.id, 'accepted')}
                  onReject={() => updateRequestStatus(req.id, 'rejected')}
                  onComplete={() => updateRequestStatus(req.id, 'completed')}
                  onRate={() => setReviewingReq(req)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Publish Local Offer */}
        <div className="card p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-ink-50">
            <Tag size={16} className="text-brand-400" /> Local Offers (Beat Delivery Apps)
          </h3>
          <p className="text-xs text-ink-500">
            Post walk-in or direct-call discounts so neighbourhood customers choose you over instant apps.
          </p>
          <div className="space-y-2.5">
            <input
              className="input !py-2.5"
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              placeholder="Offer title (e.g. 15% off morning garlands)"
            />
            <input
              className="input !py-2.5"
              value={offerDetail}
              onChange={(e) => setOfferDetail(e.target.value)}
              placeholder="Details (e.g. Direct pickup, no app markup)"
            />
            <button onClick={handleAddOffer} disabled={!offerTitle.trim()} className="btn-primary w-full !py-2.5 !text-xs disabled:opacity-40">
              <Plus size={14} /> Publish Offer
            </button>
          </div>

          {myVendor.offers && myVendor.offers.length > 0 && (
            <div className="space-y-2 border-t border-base-700/60 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Active Offers</p>
              {myVendor.offers.map((o) => (
                <div key={o.id} className="rounded-lg bg-base-800/70 p-3 text-xs">
                  <p className="font-bold text-brand-300">{o.title}</p>
                  <p className="mt-0.5 text-ink-300">{o.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Views Sparkline */}
      <div className="mt-6 card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-ink-50">Profile views this week</h3>
            <p className="text-xs text-ink-500">Hover a bar to see daily views</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-bold text-brand-300">
            <TrendingUp size={15} /> +31%
          </span>
        </div>
        <div className="mt-6">
          <Sparkline data={VIEWS_WEEK} />
          <div className="mt-2 flex gap-1.5">
            {DAYS.map((d) => (
              <span key={d} className="flex-1 text-center text-[10px] font-semibold uppercase tracking-wide text-ink-500">
                {d}
              </span>
            ))}
          </div>
        </div>
      </div>

      {reviewingReq && (
        <MutualReviewModal
          request={reviewingReq}
          reviewerRole="vendor"
          reviewerName={myVendor.name}
          onClose={() => setReviewingReq(null)}
        />
      )}
    </div>
  );
}
