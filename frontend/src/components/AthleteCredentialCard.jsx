import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import apiFetch from '../apiClient';

/**
 * AthleteCredentialCard - the athlete's own team card, in their workspace.
 *
 * The DID comes from the session (users.did at login). Status is resolved
 * live through /verify/:did, the same public check the gate runs, so the
 * athlete sees exactly what a field operator sees. The QR opens the full
 * card page, which is the owner-safe surface (not the registrar-only page).
 *
 * When no DID is linked the block says so plainly instead of pretending.
 */

const TONES = {
  Eligible: 'ok',
  Ineligible: 'bad',
  Revoked: 'bad',
  Expired: 'amber',
  Amber: 'amber',
};

const shortDid = (did) => (did.length > 26 ? `${did.slice(0, 14)}...${did.slice(-8)}` : did);

export default function AthleteCredentialCard({ did, title = 'Your team card', eyebrow = 'Credential' }) {
  const [status, setStatus] = useState({ phase: did ? 'loading' : 'empty' });

  useEffect(() => {
    if (!did) { setStatus({ phase: 'empty' }); return undefined; }
    let cancelled = false;
    (async () => {
      setStatus({ phase: 'loading' });
      try {
        const res = await apiFetch(`/verify/${encodeURIComponent(did)}`);
        if (res.status === 404) {
          if (!cancelled) setStatus({ phase: 'unregistered' });
          return;
        }
        if (!res.ok) throw new Error(`registry returned ${res.status}`);
        const data = await res.json();
        if (!cancelled) setStatus({ phase: 'ready', data });
      } catch (err) {
        if (!cancelled) setStatus({ phase: 'error', message: err.message });
      }
    })();
    return () => { cancelled = true; };
  }, [did]);

  const data = status.phase === 'ready' ? status.data : null;
  const verdict = data ? (data.eligibility || data.status || 'Amber') : null;
  const tone = verdict ? (TONES[verdict] || 'neutral') : 'neutral';
  const cardUrl = did ? `${window.location.origin}/team-card/${encodeURIComponent(did)}` : null;

  return (
    <section className="rd-panel rd-cred" aria-labelledby="rd-cred-title">
      <p className="rd-eyebrow">{eyebrow}</p>
      <h3 className="rd-panel-title" id="rd-cred-title">{title}</h3>

      {!did ? (
        <div className="rd-cred-empty">
          <span className="rd-cred-mark" aria-hidden="true">A</span>
          <p className="rd-cred-empty-line">No credential is linked to this account yet.</p>
          <p className="rd-panel-note">
            Your school registrar issues your team card. Once it is linked to your login,
            your status and QR will appear here, and a gate check will show the same answer.
          </p>
        </div>
      ) : (
        <>
          <div className="rd-cred-body">
            <div className="rd-cred-qr">
              {cardUrl && (
                <>
                  <QRCode value={cardUrl} size={92} level="M" bgColor="#FFFDF9" fgColor="#0B1F3A" />
                  <span className="rd-cred-qr-caption">Scan to open</span>
                </>
              )}
            </div>
            <div className="rd-cred-info">
              {status.phase === 'loading' && <span className="rd-verdict is-neutral">Checking...</span>}
              {status.phase === 'unregistered' && <span className="rd-verdict is-neutral">Not registered</span>}
              {status.phase === 'error' && <span className="rd-verdict is-bad">Status unavailable</span>}
              {data && <span className={`rd-verdict is-${tone}`}>{verdict}</span>}

              <dl className="rd-facts">
                <div>
                  <dt>Holder DID</dt>
                  <dd className="rd-mono" title={did}>{shortDid(did)}</dd>
                </div>
                {data?.name && (
                  <div><dt>Name</dt><dd>{data.name}</dd></div>
                )}
                {data?.age !== undefined && data?.age !== null && (
                  <div><dt>Age</dt><dd>{data.age}</dd></div>
                )}
                {status.phase === 'unregistered' && (
                  <div><dt>Registry</dt><dd>No athlete record matches this DID.</dd></div>
                )}
                {status.phase === 'error' && (
                  <div><dt>Registry</dt><dd>{status.message}</dd></div>
                )}
              </dl>
            </div>
          </div>
          <div className="rd-cred-actions">
            {cardUrl && (
              <Link to={`/team-card/${encodeURIComponent(did)}`} className="btn btn-secondary btn-sm">
                Open full card
              </Link>
            )}
            {cardUrl && (
              <Link to={`/eligibility/${encodeURIComponent(did)}`} className="btn btn-outline-secondary btn-sm">
                Public eligibility
              </Link>
            )}
          </div>
        </>
      )}
    </section>
  );
}
