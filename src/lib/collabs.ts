import type { CollabRequest } from './types';

type PartyRole = 'vendor' | 'creator';

function matchesParty(
  request: CollabRequest,
  role: PartyRole,
  profileId: string,
  profileName?: string,
): boolean {
  const asFrom =
    request.fromRole === role &&
    (request.fromId === profileId || (Boolean(profileName) && request.fromName === profileName));
  const asTo =
    request.toRole === role &&
    (request.toId === profileId || (Boolean(profileName) && request.toName === profileName));
  return asFrom || asTo;
}

/**
 * Returns the collaborations that should appear on the Collabs page:
 * only requests accepted by the receiving side (accepted, or later completed).
 * Pending and rejected requests stay in the Dashboard workflow.
 *
 * Results are de-duplicated by request id so the same accepted request can
 * never be rendered twice / overlap on the Collabs page, while genuinely
 * separate accepted requests between the same two profiles each keep a card.
 */
export function acceptedCollabsForProfile(
  requests: CollabRequest[],
  role: PartyRole,
  profileId: string,
  profileName?: string,
): CollabRequest[] {
  const seen = new Set<string>();
  const accepted: CollabRequest[] = [];

  for (const request of requests) {
    if (request.status !== 'accepted' && request.status !== 'completed') continue;
    if (!matchesParty(request, role, profileId, profileName)) continue;
    if (seen.has(request.id)) continue;
    seen.add(request.id);
    accepted.push(request);
  }

  return accepted;
}

export function pendingRequestsForProfile(
  requests: CollabRequest[],
  role: PartyRole,
  profileId: string,
  profileName?: string,
): CollabRequest[] {
  return requests.filter(
    (request) => request.status === 'pending' && matchesParty(request, role, profileId, profileName),
  );
}

/**
 * Contact-detail gate: a vendor's phone number is only revealed to an
 * influencer once a collaboration between them has started (accepted/completed).
 */
export function hasActiveCollabWith(
  requests: CollabRequest[],
  myRole: PartyRole,
  myId: string,
  myName: string | undefined,
  otherRole: PartyRole,
  otherId: string,
  otherName?: string,
): boolean {
  return requests.some((request) => {
    if (request.status !== 'accepted' && request.status !== 'completed') return false;
    const mine = matchesParty(request, myRole, myId, myName);
    const theirs = matchesParty(request, otherRole, otherId, otherName);
    return mine && theirs;
  });
}

/**
 * Reviews & ratings for vendors/influencers unlock only after the collaboration
 * has ended. Returns the completed collab between the two profiles, if any.
 */
export function completedCollabBetween(
  requests: CollabRequest[],
  a: { role: PartyRole; id: string; name?: string },
  b: { role: PartyRole; id: string; name?: string },
): CollabRequest | undefined {
  return requests.find(
    (request) =>
      request.status === 'completed' &&
      matchesParty(request, a.role, a.id, a.name) &&
      matchesParty(request, b.role, b.id, b.name),
  );
}
