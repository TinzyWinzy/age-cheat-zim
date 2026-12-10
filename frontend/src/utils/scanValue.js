// Parse whatever a scanned QR code contains into a holder DID.
//
// Three payload shapes exist in the wild for AgeTrust cards today:
//   1. A bare DID, did:ethr:0x... or did:key:...
//   2. The team card URL, https://host/team-card/<url-encoded DID>
//   3. A verifiable credential JWT from the registration success screen,
//      whose payload carries the subject DID.
// The gate scanner accepts all three so an official never has to know
// which QR a coach printed.

// A scanned team passport QR carries /team/<id>. The gate scanner opens
// the passport directly instead of treating the URL as an athlete DID.
export const parseTeamId = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.trim().match(/\/team\/(\d+)(?:[/?#\s]|$)/);
  return match ? match[1] : null;
};

const decodeJwtPayload = (value) => {
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

// Offline preview of a credential QR. The registration success QR encodes
// the full verifiable credential JWT, whose claims can be read at the
// gate with no network at all. This previews who the card claims to be
// an instant before the registry verification confirms it live.
export const parseJwtClaims = (raw) => {
  if (!raw || typeof raw !== 'string' || !raw.trim().startsWith('eyJ')) return null;
  const payload = decodeJwtPayload(raw.trim());
  if (!payload) return null;
  const vc = payload.vc || payload;
  const claims = vc.credentialSubject || vc;
  const did = typeof claims.id === 'string' && claims.id.startsWith('did:') ? claims.id : (payload.sub || null);
  if (!did || !String(did).startsWith('did:')) return null;
  return {
    did,
    name: claims.name || null,
    dob: claims.dob || null,
    gender: claims.gender || null,
    sport: claims.sport || null,
    schoolId: claims.school_id ?? claims.schoolId ?? null,
  };
};

export const parseScannedValue = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return null;

  if (value.startsWith('did:')) return value;

  const cardMatch = value.match(/\/team-card\/([^/?#\s]+)/);
  if (cardMatch) {
    try {
      const decoded = decodeURIComponent(cardMatch[1]);
      if (decoded.startsWith('did:')) return decoded;
    } catch {
      return null;
    }
  }

  const eligibilityMatch = value.match(/\/eligibility\/([^/?#\s]+)/);
  if (eligibilityMatch) {
    try {
      const decoded = decodeURIComponent(eligibilityMatch[1]);
      if (decoded.startsWith('did:')) return decoded;
    } catch {
      return null;
    }
  }

  // JWT shape: three base64url segments. The DID travels as sub (or iss
  // when the credential was issued to itself), which is how the did-jwt-vc
  // library projects the subject claim.
  const claims = parseJwtClaims(value);
  if (claims) return claims.did;
  const payload = decodeJwtPayload(value);
  const candidate = payload?.iss;
  if (typeof candidate === 'string' && candidate.startsWith('did:')) return candidate;

  return null;
};
