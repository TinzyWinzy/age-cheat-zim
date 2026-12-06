import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Spinner } from 'react-bootstrap';
import { useParams } from 'react-router-dom';
import apiFetch from '../apiClient';

/**
 * PublicEligibilityPage - the anonymous register check.
 *
 * Reads /public/eligibility/:did, which discloses only the verdict, the
 * credential status and an age band. Names, schools, dates of birth and
 * documents are never returned to the public view: the question this page
 * answers is "may this athlete play", not "who is this child".
 */

const TONES = {
  Eligible: { tone: 'success', mark: '\u2713', line: 'Credential valid \u00b7 Cleared to play' },
  Ineligible: { tone: 'error', mark: '\u2715', line: 'Not cleared \u00b7 Refer to the adjudicator' },
  Revoked: { tone: 'error', mark: '\u2715', line: 'Credential revoked \u00b7 Not cleared to play' },
  Amber: { tone: 'warning', mark: '!', line: 'Under review \u00b7 Awaiting a decision' },
  Expired: { tone: 'warning', mark: '!', line: 'Credential expired \u00b7 Re-enrolment required' },
};

const toneColors = (tone) => ({
  success: { bg: 'var(--at-success-bg)', fg: 'var(--at-success-text)', br: 'var(--at-success-border)' },
  error: { bg: 'var(--at-error-bg)', fg: 'var(--at-error-text)', br: 'var(--at-error-border)' },
  warning: { bg: 'var(--at-warning-bg)', fg: 'var(--at-warning-text)', br: 'var(--at-warning-border)' },
}[tone] || { bg: 'var(--at-neutral-100)', fg: 'var(--at-neutral-700)', br: 'var(--at-neutral-300)' });

const Field = ({ label, value, mono }) => (
  <div className="d-flex justify-content-between py-2" style={{ borderBottom: '1px solid var(--at-rule)', fontSize: 13 }}>
    <span style={{ color: 'var(--at-neutral-500)', fontFamily: 'var(--at-font-mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', alignSelf: 'center' }}>{label}</span>
    <span className={mono ? 'font-mono' : ''} style={{ fontWeight: 600, color: 'var(--at-ink)' }}>{value}</span>
  </div>
);

const PublicEligibilityPage = () => {
  const { did } = useParams();
  const [state, setState] = useState({ phase: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setState({ phase: 'loading' });
      try {
        const response = await apiFetch(`/public/eligibility/${encodeURIComponent(did)}`);
        if (response.status === 404) {
          if (!cancelled) setState({ phase: 'not-found' });
          return;
        }
        if (!response.ok) throw new Error(`registry returned ${response.status}`);
        const data = await response.json();
        if (!cancelled) setState({ phase: 'ready', data });
      } catch (err) {
        if (!cancelled) setState({ phase: 'error', message: err.message });
      }
    })();
    return () => { cancelled = true; };
  }, [did]);

  const data = state.phase === 'ready' ? state.data : null;
  const meta = data ? (TONES[data.eligibility] || TONES.Amber) : null;
  const colors = meta ? toneColors(meta.tone) : toneColors('warning');

  return (
    <Container className="py-4" style={{ minHeight: '100vh', maxWidth: 480 }}>
      <Row className="justify-content-center">
        <Col>
          <div className="text-center mb-4" style={{ padding: '20px 0' }}>
            <div style={{ fontFamily: 'var(--at-font-display)', fontSize: 18, fontWeight: 600, color: 'var(--at-ink)', marginBottom: 2 }}>AgeTrust Zimbabwe</div>
            <div className="eyebrow">Public eligibility check</div>
          </div>

          {state.phase === 'loading' && (
            <Card><Card.Body className="text-center py-5"><Spinner animation="border" /><p className="mt-2 mb-0" style={{ fontSize: 12, color: 'var(--at-neutral-500)' }}>Checking the registry...</p></Card.Body></Card>
          )}

          {state.phase === 'error' && (
            <Card>
              <Card.Body className="text-center py-4">
                <h4 style={{ color: 'var(--at-error-text)', marginBottom: 4 }}>Registry unavailable</h4>
                <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>{state.message}. Try again in a moment.</p>
              </Card.Body>
            </Card>
          )}

          {state.phase === 'not-found' && (
            <>
              <Card className="mb-3">
                <Card.Body className="text-center py-4">
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--at-neutral-100)', color: 'var(--at-neutral-500)', display: 'grid', placeItems: 'center', fontSize: 24, margin: '0 auto 12px' }} aria-hidden="true">?</div>
                  <h4 style={{ marginBottom: 4 }}>No credential found</h4>
                  <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>No athlete record matches this DID. Check the code on the card and try again.</p>
                </Card.Body>
              </Card>
              <Card><Card.Body className="text-center"><p style={{ fontSize: 10, color: 'var(--at-neutral-400)', margin: 0, fontFamily: 'var(--at-font-mono)', wordBreak: 'break-all' }}>{did}</p></Card.Body></Card>
            </>
          )}

          {data && (
            <>
              <Card className="mb-3">
                <Card.Body className="text-center" style={{ padding: '24px 16px' }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: colors.bg, color: colors.fg, display: 'grid', placeItems: 'center', fontSize: 28, margin: '0 auto 12px', fontWeight: 700, border: `1px solid ${colors.br}` }} aria-hidden="true">
                    {meta.mark}
                  </div>
                  <h4 style={{ color: colors.fg, marginBottom: 4 }}>{data.eligibility}</h4>
                  <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', marginBottom: 0 }}>{meta.line}</p>
                </Card.Body>
              </Card>

              <Card className="mb-3">
                <Card.Body>
                  <h5 style={{ marginBottom: 10, fontSize: 14 }}>Registry record</h5>
                  <Field label="Eligibility" value={data.eligibility} />
                  <Field label="Credential" value={data.status} />
                  <Field label="Age band" value={data.ageBand} />
                  <Field label="Checked" value={new Date(data.checkedAt).toLocaleString()} />
                </Card.Body>
              </Card>

              <Card>
                <Card.Body className="text-center">
                  <p style={{ fontSize: 11, color: 'var(--at-neutral-500)', marginBottom: 8 }}>No authentication required · Read-only view · No personal data shown</p>
                  <p style={{ fontSize: 10, color: 'var(--at-neutral-400)', margin: 0, fontFamily: 'var(--at-font-mono)', wordBreak: 'break-all' }}>{data.did}</p>
                </Card.Body>
              </Card>
            </>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default PublicEligibilityPage;
