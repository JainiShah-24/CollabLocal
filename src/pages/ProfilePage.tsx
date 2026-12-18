import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Facebook,
  Instagram,
  LockKeyhole,
  MapPin,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  UserRound,
  Youtube,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import {
  AREAS,
  CATEGORIES,
  CREATOR_NICHES,
  ROLE_LABELS,
  formatVendorHours,
  hoursFromOpenTime,
  type CollabType,
  type Creator,
  type UserAccount,
  type UserRole,
  type Vendor,
  type VendorTimeSlot,
} from '@/lib/types';
import { formatPhone } from '@/lib/phone';
import { BusinessHoursEditor } from '@/components/BusinessHoursEditor';
import { ErrorBanner, PhotoOrFallback } from '@/components/ui';

function areaOptions(currentArea?: string): string[] {
  const set = new Set<string>([...AREAS]);
  if (currentArea) set.add(currentArea);
  return Array.from(set);
}

function AccountHeader({ account }: { account: UserAccount }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-700 bg-base-900/90 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-300">
        <span className="chip border border-teal-300/25 bg-teal-400/10 text-teal-200">
          <ShieldCheck size={12} /> OTP verified
        </span>
        <span>
          Signed in as <strong className="text-ink-50">{account.name}</strong>
        </span>
        <span className="chip bg-brand-500/15 uppercase text-brand-300">{ROLE_LABELS[account.role]}</span>
      </div>
      <span className="text-[11px] font-semibold text-ink-500">One mobile number · one registered role</span>
    </div>
  );
}

function PhoneLockedField({ phone }: { phone: string }) {
  return (
    <div>
      <label htmlFor="profile-phone" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
        <LockKeyhole size={12} /> Mobile number (cannot be changed)
      </label>
      <input
        id="profile-phone"
        className="input mt-2 cursor-not-allowed !border-base-700 !bg-base-900/70 !text-ink-400"
        value={formatPhone(phone)}
        readOnly
        aria-readonly="true"
        tabIndex={-1}
      />
      <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
        Your OTP-verified mobile number is your permanent login ID and role lock — it can never be edited or moved to
        another role.
      </p>
    </div>
  );
}

function AccountNameAreaFields({
  account,
  name,
  setName,
  area,
  setArea,
}: {
  account: UserAccount;
  name: string;
  setName: (value: string) => void;
  area: string;
  setArea: (value: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="profile-name" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
          {account.role === 'vendor' ? 'Owner / account name' : 'Full name'}
        </label>
        <input
          id="profile-name"
          className="input mt-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
        />
      </div>
      <div>
        <label htmlFor="profile-area" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
          <MapPin size={12} /> Locality
        </label>
        <select id="profile-area" className="input mt-2" value={area} onChange={(event) => setArea(event.target.value)}>
          {areaOptions(area).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function SavedBanner({ saved }: { saved: boolean }) {
  if (!saved) return null;
  return (
    <div className="mt-5 flex items-center gap-2 rounded-xl border border-teal-300/25 bg-teal-400/10 px-4 py-3 text-sm font-semibold text-teal-200">
      <CheckCircle2 size={16} /> Profile changes saved.
    </div>
  );
}

function DeleteAccountCard() {
  const openExitPrompt = useApp((s) => s.openExitPrompt);
  return (
    <div className="mt-8 rounded-2xl border border-coral-500/30 bg-coral-500/[0.06] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-ink-50">Delete account permanently</p>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-400">
            Permanently remove your registration and linked profile from the database, then return
            to the sign-in page. This cannot be undone.
          </p>
        </div>
        <button
          id="profile-delete-account"
          type="button"
          onClick={openExitPrompt}
          className="inline-flex items-center gap-2 rounded-xl border border-coral-500/40 bg-coral-500/15 px-4 py-2.5 text-xs font-bold text-coral-200 transition-colors hover:bg-coral-500/25"
        >
          <Trash2 size={14} /> Delete account
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Customer profile                                                   */
/* ------------------------------------------------------------------ */

function CustomerProfile({ account }: { account: UserAccount }) {
  const updateAccountProfile = useApp((s) => s.updateAccountProfile);
  const setPage = useApp((s) => s.setPage);
  const vendors = useApp((s) => s.vendors);
  const [name, setName] = useState(account.name);
  const [area, setArea] = useState(account.area);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    updateAccountProfile({ name: name.trim(), area });
    setSaved(true);
  };

  const savedCount = account.savedVendorIds.length;
  const unlockedCount = account.unlockedVendorIds.filter((id) => vendors.some((v) => v.id === id)).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 animate-fade-in">
      <AccountHeader account={account} />
      <p className="section-label">Customer Profile</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50">Your details</h1>
      <p className="mt-1.5 text-sm text-ink-500">
        Keep your name and locality up to date. Your mobile number stays locked to this Customer account.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-6 sm:p-7 lg:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-accent-400 font-display text-lg font-extrabold text-white">
              {account.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink-50">{account.name}</p>
              <p className="text-xs text-ink-500">
                {ROLE_LABELS[account.role]} · {account.area}, Vadodara
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <AccountNameAreaFields account={account} name={name} setName={setName} area={area} setArea={setArea} />
            <PhoneLockedField phone={account.phone} />
          </div>

          {error && (
            <div className="mt-5">
              <ErrorBanner message={error} />
            </div>
          )}
          <SavedBanner saved={saved} />

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              id="profile-save"
              onClick={save}
              className="btn-primary"
            >
              <Save size={15} /> Save changes
            </button>
            <button onClick={() => setPage('dashboard')} className="btn-ghost">
              Back to Dashboard
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <p className="flex items-center gap-2 text-sm font-bold text-ink-50">
              <Crown size={16} className="text-accent-400" /> Plan
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">
              {account.consumerPass
                ? 'Customer Direct Contact Pass is active — unlimited direct contact unlocks.'
                : 'Free browse plan — 1st contact unlock free, then ₹9 per unlock.'}
            </p>
            <button onClick={() => setPage('pricing')} className="btn-ghost mt-3 w-full !py-2 !text-xs">
              Manage customer plan
            </button>
          </div>
          <div className="card p-6">
            <p className="text-sm font-bold text-ink-50">Your activity</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-base-800/70 p-3">
                <p className="font-display text-2xl font-bold text-brand-300">{unlockedCount}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">Contacts unlocked</p>
              </div>
              <div className="rounded-xl bg-base-800/70 p-3">
                <p className="font-display text-2xl font-bold text-accent-300">{savedCount}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">Vendors saved</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <DeleteAccountCard />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Influencer profile                                                 */
/* ------------------------------------------------------------------ */

function CreatorProfile({ account, creator }: { account: UserAccount; creator: Creator }) {
  const updateAccountProfile = useApp((s) => s.updateAccountProfile);
  const updateCreatorProfile = useApp((s) => s.updateCreatorProfile);
  const setPage = useApp((s) => s.setPage);

  const presetNiche = (CREATOR_NICHES as readonly string[]).includes(creator.niche);
  const [name, setName] = useState(account.name);
  const [area, setArea] = useState(creator.area || account.area);
  const [nicheChoice, setNicheChoice] = useState(presetNiche ? creator.niche : 'Other');
  const [customNiche, setCustomNiche] = useState(presetNiche ? '' : creator.niche);
  const [instagram, setInstagram] = useState(creator.instagram);
  const [facebookOn, setFacebookOn] = useState(Boolean(creator.facebook));
  const [facebook, setFacebook] = useState(
    creator.facebook === 'Available on request' ? '' : creator.facebook ?? '',
  );
  const [youtubeOn, setYoutubeOn] = useState(Boolean(creator.youtube));
  const [youtube, setYoutube] = useState(
    creator.youtube === 'Available on request' ? '' : creator.youtube ?? '',
  );
  const [followers, setFollowers] = useState(String(creator.followers));
  const [engagement, setEngagement] = useState(String(creator.engagement));
  const [avgViews, setAvgViews] = useState(creator.avgViews ?? '');
  const [bio, setBio] = useState(creator.bio);
  const [pitch, setPitch] = useState(creator.growthPitch ?? '');
  const [charges, setCharges] = useState(creator.charges ?? '');
  const [collabTypes, setCollabTypes] = useState<CollabType[]>(creator.collabTypes ?? ['Barter']);
  const [categories, setCategories] = useState<string[]>(creator.categories ?? []);
  const [image, setImage] = useState(creator.image);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedNiche = nicheChoice === 'Other' ? customNiche.trim() : nicheChoice;

  const toggleCollabType = (type: CollabType) => {
    setSaved(false);
    setCollabTypes((previous) => (previous.includes(type) ? previous.filter((item) => item !== type) : [...previous, type]));
  };
  const toggleCategory = (category: string) => {
    setSaved(false);
    setCategories((previous) => (previous.includes(category) ? previous.filter((item) => item !== category) : [...previous, category]));
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        updateCreatorProfile(creator.id, { image: reader.result });
        setSaved(true);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const removePhoto = () => {
    setImage('');
    updateCreatorProfile(creator.id, { image: '' });
    setSaved(true);
  };

  const save = () => {
    setError(null);
    setSaved(false);
    const handle = instagram.trim().replace(/^@/, '');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (resolvedNiche.length < 2) {
      setError('Choose a niche, or type a custom niche when "Other" is selected.');
      return;
    }
    if (handle.length < 2 || !/^[A-Za-z0-9._]+$/.test(handle)) {
      setError('Enter a valid Instagram profile ID (letters, numbers, dots and underscores only).');
      return;
    }
    const followerCount = Number(followers);
    if (!Number.isFinite(followerCount) || followerCount < 100) {
      setError('Enter your follower count (at least 100).');
      return;
    }

    updateAccountProfile({ name: name.trim(), area });
    updateCreatorProfile(creator.id, {
      name: name.trim(),
      area,
      niche: resolvedNiche,
      instagram: handle,
      facebook: facebookOn ? facebook.trim() || 'Available on request' : '',
      youtube: youtubeOn ? youtube.trim() || 'Available on request' : '',
      followers: Math.max(100, Math.round(followerCount)),
      engagement: Math.max(0.1, Number(engagement) || creator.engagement || 5),
      avgViews: avgViews.trim() || undefined,
      bio: bio.trim() || `${resolvedNiche} based in ${area}, Vadodara.`,
      growthPitch: pitch.trim() || creator.growthPitch,
      charges: charges.trim() || 'Open to Barter or Paid',
      collabTypes: collabTypes.length ? collabTypes : ['Barter'],
      categories: categories.length ? categories : ['Street Food'],
      image,
    });
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 animate-fade-in">
      <AccountHeader account={account} />
      <p className="section-label text-coral-300">Influencer Profile</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50">Edit your creator profile</h1>
      <p className="mt-1.5 text-sm text-ink-500">
        Update your photo, niche, social channels and reach. Your account mobile number is read-only.
      </p>

      <div className="card mt-6 p-6 sm:p-8">
        {/* Profile photo */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-50">
              <UserRound size={17} className="text-coral-300" /> Profile photo
            </h2>
            {image && (
              <button
                type="button"
                id="profile-remove-photo"
                onClick={removePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-coral-500/35 bg-coral-500/10 px-3 py-1.5 text-xs font-bold text-coral-300 transition-colors hover:bg-coral-500/20"
              >
                <Trash2 size={13} /> Remove photo
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {image ? (
              <PhotoOrFallback src={image} name={name || creator.name} className="h-24 w-24 rounded-2xl border-2 border-coral-400 text-2xl" />
            ) : (
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-base-600 bg-base-900/60 text-center text-[10px] font-semibold text-ink-500">
                <UserRound size={22} className="mb-1" />
                No photo
              </div>
            )}
            <div className="space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-500/40 bg-brand-500/10 px-3.5 py-2.5 text-xs font-bold text-brand-300 transition-colors hover:bg-brand-500/20">
                <Upload size={13} /> {image ? 'Update photo' : 'Add photo'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
              <p className="max-w-xs text-[11px] leading-relaxed text-ink-500">
                Upload a square photo to replace it instantly, or remove it to show your initials instead.
              </p>
            </div>
          </div>
        </section>

        <div className="my-7 h-px bg-base-700/70" />

        <section className="space-y-4">
          <AccountNameAreaFields account={account} name={name} setName={setName} area={area} setArea={setArea} />
          <PhoneLockedField phone={account.phone} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-creator-instagram" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                <Instagram size={12} /> Instagram profile ID
              </label>
              <div className="relative mt-2">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-500">@</span>
                <input
                  id="profile-creator-instagram"
                  className="input !pl-8"
                  value={instagram}
                  onChange={(event) => {
                    setInstagram(event.target.value.replace(/^@/, ''));
                    setSaved(false);
                  }}
                  autoCapitalize="none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="profile-creator-niche" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                Creator niche
              </label>
              <select
                id="profile-creator-niche"
                className="input mt-2"
                value={nicheChoice}
                onChange={(event) => {
                  setNicheChoice(event.target.value);
                  setSaved(false);
                }}
              >
                {CREATOR_NICHES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
                <option value="Other">Other (write my own niche)</option>
              </select>
              {nicheChoice === 'Other' && (
                <input
                  id="profile-creator-niche-other"
                  className="input mt-2"
                  value={customNiche}
                  onChange={(event) => {
                    setCustomNiche(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="e.g. Travel & Food Vlogger"
                />
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-base-700 bg-base-900/50 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-100">
                <input
                  type="checkbox"
                  checked={facebookOn}
                  onChange={(event) => {
                    setFacebookOn(event.target.checked);
                    setSaved(false);
                  }}
                  className="h-4 w-4 accent-coral-400"
                />
                <Facebook size={15} className="text-[#6ea8ff]" /> Facebook page
              </label>
              {facebookOn && (
                <input
                  className="input mt-2.5 !py-2.5 text-xs"
                  value={facebook}
                  onChange={(event) => {
                    setFacebook(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="Page name or https://facebook.com/yourpage"
                />
              )}
            </div>
            <div className="rounded-xl border border-base-700 bg-base-900/50 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-100">
                <input
                  type="checkbox"
                  checked={youtubeOn}
                  onChange={(event) => {
                    setYoutubeOn(event.target.checked);
                    setSaved(false);
                  }}
                  className="h-4 w-4 accent-coral-400"
                />
                <Youtube size={15} className="text-[#ff6b6b]" /> YouTube channel
              </label>
              {youtubeOn && (
                <input
                  className="input mt-2.5 !py-2.5 text-xs"
                  value={youtube}
                  onChange={(event) => {
                    setYoutube(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="Channel handle or https://youtube.com/@yourchannel"
                />
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="profile-followers" className="text-[11px] font-semibold text-ink-500">Followers</label>
              <input
                id="profile-followers"
                type="number"
                min={100}
                className="input mt-1.5"
                value={followers}
                onChange={(event) => {
                  setFollowers(event.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label htmlFor="profile-engagement" className="text-[11px] font-semibold text-ink-500">Engagement %</label>
              <input
                id="profile-engagement"
                className="input mt-1.5"
                value={engagement}
                onChange={(event) => {
                  setEngagement(event.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label htmlFor="profile-avg-views" className="text-[11px] font-semibold text-ink-500">Avg. views / reel</label>
              <input
                id="profile-avg-views"
                className="input mt-1.5"
                value={avgViews}
                onChange={(event) => {
                  setAvgViews(event.target.value);
                  setSaved(false);
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-pitch" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              How you help vendors grow
            </label>
            <textarea
              id="profile-pitch"
              className="input mt-2"
              rows={2}
              value={pitch}
              onChange={(event) => {
                setPitch(event.target.value);
                setSaved(false);
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-charges" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                Charges &amp; terms
              </label>
              <input
                id="profile-charges"
                className="input mt-2"
                value={charges}
                onChange={(event) => {
                  setCharges(event.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">Preferred collab types</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(['Barter', 'Paid', 'Hybrid'] as CollabType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleCollabType(type)}
                    className={`chip border px-3 py-1.5 transition-colors ${
                      collabTypes.includes(type)
                        ? 'border-coral-400 bg-coral-500/15 text-coral-300'
                        : 'border-base-600 bg-base-900/50 text-ink-300'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">Categories you cover</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleCategory(category)}
                  className={`chip border transition-colors ${
                    categories.includes(category)
                      ? 'border-coral-400 bg-coral-500/15 text-coral-300'
                      : 'border-base-600 bg-base-800/70 text-ink-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              Short bio
            </label>
            <textarea
              id="profile-bio"
              className="input mt-2"
              rows={2}
              value={bio}
              onChange={(event) => {
                setBio(event.target.value);
                setSaved(false);
              }}
            />
          </div>
        </section>

        {error && (
          <div className="mt-5">
            <ErrorBanner message={error} />
          </div>
        )}
        <SavedBanner saved={saved} />

        <div className="mt-6 flex flex-wrap gap-3">
          <button id="profile-save" onClick={save} className="btn-primary">
            <Save size={15} /> Save profile
          </button>
          <button onClick={() => setPage('dashboard')} className="btn-ghost">
            Back to Dashboard
          </button>
        </div>
      </div>

      <DeleteAccountCard />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vendor profile                                                     */
/* ------------------------------------------------------------------ */

function VendorProfile({ account, vendor }: { account: UserAccount; vendor: Vendor }) {
  const updateAccountProfile = useApp((s) => s.updateAccountProfile);
  const updateVendorProfile = useApp((s) => s.updateVendorProfile);
  const setPage = useApp((s) => s.setPage);

  const presetCategory = (CATEGORIES as readonly string[]).includes(vendor.category);
  const [name, setName] = useState(account.name);
  const [area, setArea] = useState(vendor.area || account.area);
  const [businessName, setBusinessName] = useState(vendor.name);
  const [categoryChoice, setCategoryChoice] = useState(presetCategory ? vendor.category : 'Other');
  const [customCategory, setCustomCategory] = useState(presetCategory ? '' : vendor.category);
  const [description, setDescription] = useState(vendor.description);
  const [hours, setHours] = useState<VendorTimeSlot[]>(
    vendor.hours && vendor.hours.length ? vendor.hours : hoursFromOpenTime(vendor.openTime),
  );
  const [image, setImage] = useState(vendor.image);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedCategory = categoryChoice === 'Other' ? customCategory.trim() : categoryChoice;

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        updateVendorProfile(vendor.id, { image: reader.result });
        setSaved(true);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const removePhoto = () => {
    setImage('');
    updateVendorProfile(vendor.id, { image: '' });
    setSaved(true);
  };

  const save = () => {
    setError(null);
    setSaved(false);
    if (name.trim().length < 2) {
      setError('Please enter the owner / account name.');
      return;
    }
    if (businessName.trim().length < 2) {
      setError('Please enter your business name.');
      return;
    }
    if (resolvedCategory.length < 2) {
      setError('Choose a category, or type a custom category when "Other" is selected.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Add a short description (at least 10 characters).');
      return;
    }
    updateAccountProfile({ name: name.trim(), area });
    updateVendorProfile(vendor.id, {
      name: businessName.trim(),
      category: resolvedCategory,
      description: description.trim(),
      area,
      hours,
      openTime: formatVendorHours(hours),
      image,
    });
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 animate-fade-in">
      <AccountHeader account={account} />
      <p className="section-label">Local Vendor Profile</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink-50">Edit your business profile</h1>
      <p className="mt-1.5 text-sm text-ink-500">
        Update your business photo, category, description and flexible hours. Your account mobile number is read-only.
      </p>

      <div className="card mt-6 p-6 sm:p-8">
        {/* Business photo */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-50">
              <Store size={17} className="text-brand-300" /> Profile photo
            </h2>
            {image && (
              <button
                type="button"
                id="profile-remove-photo"
                onClick={removePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-coral-500/35 bg-coral-500/10 px-3 py-1.5 text-xs font-bold text-coral-300 transition-colors hover:bg-coral-500/20"
              >
                <Trash2 size={13} /> Remove photo
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {image ? (
              <PhotoOrFallback src={image} name={businessName || vendor.name} variant="store" className="h-24 w-24 rounded-2xl border-2 border-brand-400 text-3xl" />
            ) : (
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-base-600 bg-base-900/60 text-center text-[10px] font-semibold text-ink-500">
                <Store size={22} className="mb-1" />
                No photo
              </div>
            )}
            <div className="space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-500/40 bg-brand-500/10 px-3.5 py-2.5 text-xs font-bold text-brand-300 transition-colors hover:bg-brand-500/20">
                <Upload size={13} /> {image ? 'Update photo' : 'Add photo'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
              <p className="max-w-xs text-[11px] leading-relaxed text-ink-500">
                Upload a real photo of your stall, shop or work to replace it instantly, or remove it to show a shop
                placeholder.
              </p>
            </div>
          </div>
        </section>

        <div className="my-7 h-px bg-base-700/70" />

        <section className="space-y-4">
          <AccountNameAreaFields account={account} name={name} setName={setName} area={area} setArea={setArea} />
          <PhoneLockedField phone={account.phone} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-business-name" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                Business / descriptive name
              </label>
              <input
                id="profile-business-name"
                className="input mt-2"
                value={businessName}
                onChange={(event) => {
                  setBusinessName(event.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label htmlFor="profile-vendor-category" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
                Category
              </label>
              <select
                id="profile-vendor-category"
                className="input mt-2"
                value={categoryChoice}
                onChange={(event) => {
                  setCategoryChoice(event.target.value);
                  setSaved(false);
                }}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
                <option value="Other">Other (add my own category)</option>
              </select>
              {categoryChoice === 'Other' && (
                <input
                  id="profile-vendor-category-other"
                  className="input mt-2"
                  value={customCategory}
                  onChange={(event) => {
                    setCustomCategory(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="e.g. Pet Grooming, Handmade Candles"
                />
              )}
            </div>
          </div>

          <div>
            <label htmlFor="profile-vendor-description" className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              What do you sell or repair?
            </label>
            <textarea
              id="profile-vendor-description"
              className="input mt-2"
              rows={3}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(false);
              }}
            />
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-ink-500">
              <Clock size={12} /> Business hours — flexible AM/PM slots
            </p>
            <div className="mt-2.5">
              <BusinessHoursEditor
                slots={hours}
                onChange={(next) => {
                  setHours(next);
                  setSaved(false);
                }}
                idPrefix="profile-vendor-hours"
              />
            </div>
          </div>
        </section>

        {error && (
          <div className="mt-5">
            <ErrorBanner message={error} />
          </div>
        )}
        <SavedBanner saved={saved} />

        <div className="mt-6 flex flex-wrap gap-3">
          <button id="profile-save" onClick={save} className="btn-primary">
            <Save size={15} /> Save profile
          </button>
          <button onClick={() => setPage('dashboard')} className="btn-ghost">
            Back to Dashboard
          </button>
        </div>
      </div>

      <DeleteAccountCard />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page switch                                                        */
/* ------------------------------------------------------------------ */

export function ProfilePage() {
  const currentUser = useApp((s) => s.currentUser());
  const vendors = useApp((s) => s.vendors);
  const creators = useApp((s) => s.creators);
  const setPage = useApp((s) => s.setPage);

  if (!currentUser) return null;

  if (currentUser.role === 'consumer') {
    return <CustomerProfile account={currentUser} />;
  }

  if (currentUser.role === 'creator') {
    const myCreator =
      creators.find((c) => c.id === currentUser.creatorId) ??
      creators.find((c) => c.ownerUserId === currentUser.id);
    if (!myCreator) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <div className="card p-8 text-center">
            <Sparkles size={26} className="mx-auto text-coral-300" />
            <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Complete your influencer profile first</h1>
            <button onClick={() => setPage('onboarding')} className="btn-primary mt-5">
              Complete registration
            </button>
          </div>
        </div>
      );
    }
    return <CreatorProfile account={currentUser} creator={myCreator} />;
  }

  const myVendor =
    vendors.find((v) => v.id === currentUser.vendorId) ??
    vendors.find((v) => v.ownerUserId === currentUser.id);
  if (!myVendor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="card p-8 text-center">
          <Store size={26} className="mx-auto text-brand-300" />
          <h1 className="mt-3 font-display text-2xl font-bold text-ink-50">Complete your vendor profile first</h1>
          <button onClick={() => setPage('onboarding')} className="btn-primary mt-5">
            Complete registration
          </button>
        </div>
      </div>
    );
  }
  return <VendorProfile account={currentUser} vendor={myVendor} />;
}

// Re-export for callers that prefer importing role type from pages.
export type { UserRole };
