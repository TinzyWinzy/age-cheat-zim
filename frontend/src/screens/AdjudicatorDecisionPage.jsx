import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Button, Form, Badge, Spinner, Alert } from 'react-bootstrap';
import { useParams, Link } from 'react-router-dom';
import apiFetch from '../apiClient';

/**
 * AdjudicatorDecisionPage - decides one real case from /api/cases/:id.
 *
 * Evidence first, decision second. Submitting records the decision and its
 * rationale in the case and the hash-chained audit log. A revoke-both
 * decision only queues a revocation request: enforcement still needs a
 * second official under dual control.
 */

const DECISIONS = [
  { value: 'issue-a', label: 'Issue A, freeze B' },
  { value: 'freeze-both', label: 'Freeze both cases' },
  { value: 'revoke-both', label: 'Revoke both credentials (queues dual-control approval)' },
  { value: 'request-evidence', label: 'Request more evidence' },
];

const SIGNAL_STYLE = {
  Decisive: { bg: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: 'var(--at-error-border)' },
  High: { bg: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: 'var(--at-warning-border)' },
  Medium: { bg: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: 'var(--at-warning-border)' },
  Low: { bg: 'var(--at-neutral-100)', color: 'var(--at-neutral-700)', border: 'var(--at-neutral-300)' },
};

const Fact = ({ label, value }) => (
  <div className="d-flex justify-content-between py-2" style={{ borderBottom: '1px solid var(--at-rule)', fontSize: 12.5 }}>
    <span style={{ color: 'var(--at-neutral-500)', fontFamily: 'var(--at-font-mono)', fontSize: 9.5, letterSpacing: '0.1em', textTransform: 'uppercase', alignSelf: 'center' }}>{label}</span>
    <span style={{ fontWeight: 600, textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
  </div>
);

const AdjudicatorDecisionPage = () => {
  const { caseId } = useParams();
  const [caseData, setCaseData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [decision, setDecision] = useState('');
  const [rationale, setRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await apiFetch(`/cases/${encodeURIComponent(caseId)}`);
        if (!response.ok) throw new Error(response.status === 404 ? 'This case does not exist.' : `cases endpoint returned ${response.status}`);
        const data = await response.json();
        if (!cancelled) setCaseData(data);
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [caseId]);

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await apiFetch(`/cases/${encodeURIComponent(caseId)}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, rationale }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || `decision endpoint returned ${response.status}`);
      setResult(data);
      setCaseData(data);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{loadError}</Alert>
        <Link to="/cases" className="btn btn-secondary btn-sm">Back to cases</Link>
      </Container>
    );
  }

  if (!caseData) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" />
        <p className="mt-2 mb-0" style={{ fontSize: 12, color: 'var(--at-neutral-500)' }}>Loading case {caseId}...</p>
      </Container>
    );
  }

  const sig = SIGNAL_STYLE[caseData.signal] || SIGNAL_STYLE.Medium;
  const decided = caseData.status !== 'open';

  return (
    <Container fluid className="py-4">
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <p className="eyebrow mb-1">Adjudication panel</p>
              <h2 style={{ marginBottom: 2 }}>Adjudicator decision</h2>
              <p className="font-mono" style={{ fontSize: 11, color: 'var(--at-neutral-500)', margin: 0 }}>
                {caseData.caseRef} · Policy {caseData.policyVersion} · {caseData.daysLeft === null ? 'no deadline' : caseData.daysLeft === 0 ? 'deadline passed' : `${caseData.daysLeft} days until auto-escalation`}
              </p>
            </div>
            <Badge style={{ background: sig.bg, color: sig.color, border: `1px solid ${sig.border}`, fontSize: 10 }}>{caseData.signal} signal</Badge>
          </div>

          {decided && (
            <Alert variant={caseData.decision === 'request-evidence' ? 'warning' : 'success'}>
              <strong>Decided.</strong> {caseData.decision} · by {caseData.decidedByName || 'panel'} · {caseData.decidedAt ? new Date(caseData.decidedAt).toLocaleString() : ''}
              {caseData.rationale && <div style={{ marginTop: 6, fontSize: 12.5 }}>Rationale: {caseData.rationale}</div>}
              {result?.revocationRequestId && <div style={{ marginTop: 6, fontSize: 12.5 }}>Revocation request #{result.revocationRequestId} queued for dual-control approval.</div>}
            </Alert>
          )}

          <Row className="g-3 mb-3">
            <Col md={7}>
              <Card className="h-100">
                <Card.Body>
                  <h5 style={{ marginBottom: 10, fontSize: 14 }}>The subject</h5>
                  <Fact label="Athlete" value={caseData.athleteName || 'Unregistered DID'} />
                  <Fact label="Holder DID" value={caseData.athleteDid} />
                  <Fact label="Credential status" value={caseData.athleteStatus || 'unknown'} />
                  <Fact label="Match score" value={caseData.score === null ? 'not recorded' : caseData.score.toFixed(4)} />
                  <Fact label="Opened" value={new Date(caseData.createdAt).toLocaleString()} />
                  <Fact label="Policy version" value={caseData.policyVersion} />
                </Card.Body>
              </Card>
            </Col>
            <Col md={5}>
              <Card className="h-100">
                <Card.Body>
                  <h5 style={{ marginBottom: 10, fontSize: 14 }}>Evidence</h5>
                  <div style={{ background: sig.bg, border: `1px solid ${sig.border}`, borderRadius: 4, padding: '8px 10px', fontSize: 11.5, fontWeight: 600, color: sig.color, marginBottom: 10 }}>
                    {caseData.signal} signal · the hash-chained log holds the full evidence trail for this DID.
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', lineHeight: 1.6, margin: 0 }}>
                    Compare the registration documents against the subject above before deciding. Every entry is replayable from the audit log.
                  </p>
                  {caseData.athleteDid && (
                    <Link to={`/logs`} className="btn btn-outline-secondary btn-sm mt-3">Open audit log</Link>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card>
            <Card.Body>
              <h5 style={{ marginBottom: 10, fontSize: 14 }}>Your decision</h5>
              {submitError && <Alert variant="danger" style={{ fontSize: 12 }}>{submitError}</Alert>}
              <fieldset disabled={decided || submitting}>
                <Form.Group className="mb-3">
                  <Form.Label>Decision</Form.Label>
                  <Form.Select value={decision} onChange={(e) => setDecision(e.target.value)} required>
                    <option value="">Select decision</option>
                    {DECISIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Rationale (required)</Form.Label>
                  <Form.Control as="textarea" rows={4} placeholder="Explain your decision with evidence references..." value={rationale} onChange={(e) => setRationale(e.target.value)} required />
                </Form.Group>
                <div className="d-flex gap-2">
                  <Button variant="danger" className="flex-grow-1" disabled={!decision || !rationale.trim() || decided} onClick={submit}>
                    {submitting ? 'Recording...' : 'Confirm decision'}
                  </Button>
                  <Link to="/cases" className="btn btn-secondary">Back to cases</Link>
                </div>
              </fieldset>
              <div style={{ fontSize: 11, color: 'var(--at-neutral-500)', marginTop: 8 }}>
                The decision is recorded in the case and the audit log, and cannot be edited afterwards. A revocation still needs a second official under dual control.
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AdjudicatorDecisionPage;
