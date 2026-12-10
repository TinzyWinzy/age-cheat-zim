import { describe, expect, it } from 'vitest';
import { parseScannedValue, parseTeamId, parseJwtClaims } from './scanValue';

const DID = 'did:ethr:0xBfEB20b4e12E5b5D4952c18b180A0Ca5849A69cB';

const toBase64Url = (obj) => btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('parseScannedValue', () => {
  it('accepts a bare DID', () => {
    expect(parseScannedValue(DID)).toEqual(DID);
  });

  it('extracts the DID from a team card URL', () => {
    expect(parseScannedValue(`https://age-cheat-zim.vercel.app/team-card/${encodeURIComponent(DID)}`)).toEqual(DID);
  });

  it('extracts the DID from a public eligibility URL', () => {
    expect(parseScannedValue(`https://age-cheat-zim.vercel.app/eligibility/${encodeURIComponent(DID)}`)).toEqual(DID);
  });

  it('extracts the subject DID from a verifiable credential JWT', () => {
    const jwt = `${toBase64Url({ alg: 'ES256' })}.${toBase64Url({ sub: DID, iss: 'did:ethr:issuer' })}.signature`;
    expect(parseScannedValue(jwt)).toEqual(DID);
  });

  it('extracts a team passport id from a team URL', () => {
    expect(parseTeamId('https://age-cheat-zim.vercel.app/team/42')).toEqual('42');
    expect(parseTeamId(`https://age-cheat-zim.vercel.app/team-card/${encodeURIComponent(DID)}`)).toBeNull();
  });

  it('reads offline claims from a credential JWT', () => {
    const jwt = `${toBase64Url({ alg: 'ES256' })}.${toBase64Url({ sub: DID, name: 'Tadiwa Moyo', dob: '2012-03-14', sport: 'Soccer' })}.signature`;
    expect(parseJwtClaims(jwt)).toMatchObject({ did: DID, name: 'Tadiwa Moyo', dob: '2012-03-14', sport: 'Soccer' });
    expect(parseJwtClaims('not-a-jwt')).toBeNull();
  });

  it('rejects empty and unrelated values', () => {
    expect(parseScannedValue('')).toBeNull();
    expect(parseScannedValue('hello world')).toBeNull();
    expect(parseScannedValue(null)).toBeNull();
  });
});
