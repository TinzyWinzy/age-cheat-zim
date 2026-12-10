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
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
      const payloadJson = JSON.parse(new TextDecoder().decode(bytes));
      const candidate = payloadJson.sub || payloadJson.iss;
      if (typeof candidate === 'string' && candidate.startsWith('did:')) return candidate;
    } catch {
      return null;
    }
  }

  return null;
};
