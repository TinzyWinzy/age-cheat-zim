import React, { useEffect, useState } from 'react';
import { Container, Card, Table, Badge, Spinner, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import apiFetch from '../apiClient';

/**
 * CaseListPage - the adjudicator's panel queue, read from /api/cases.
 * Rows link to /decide/:caseId. No invented cases: an empty queue says so.
 */

const SIGNAL_STYLE = {
  Decisive: { bg: 'var(--at-error-bg)', color: 'var(--at-error-text)' },
  High: { bg: 'var(--at-warning-bg)', color: 'var(--at-warning-text)' },
  Medium: { bg: 'var(--at-warning-bg)', color: 'var(--at-warning-text)' },
  Low: { bg: 'var(--at-neutral-100)', color: 'var(--at-neutral-700)' },
};

const CaseListPage = () => {
  const [cases, setCases] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await apiFetch('/cases');
        if (!response.ok) throw new Error(`cases endpoint returned ${response.status}`);
        const data = await response.json();
        if (!cancelled) setCases(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const open = cases ? cases.filter((c) => c.status === 'open').length : 0;

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-4 pb-3" style={{ borderBottom: '1.5px solid var(--at-ink)' }}>
        <div>
          <p className="eyebrow mb-1">Adjudication panel</p>
          <h2 style={{ marginBottom: 0 }}>Case list</h2>
        </div>
        {cases && (
          <span className="font-mono" style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--at-neutral-500)' }}>
            {open} open · {cases.length} total
          </span>
        )}
      </div>

      {error && <Alert variant="danger">Could not load cases: {error}</Alert>}

      {!cases && !error && (
        <div className="text-center py-5"><Spinner animation="border" /><p className="mt-2 mb-0" style={{ fontSize: 12, color: 'var(--at-neutral-500)' }}>Loading the panel queue...</p></div>
      )}

      {cases && cases.length === 0 && (
        <Card>
          <Card.Body className="text-center py-5">
            <div style={{ fontSize: 40, marginBottom: 8, opacity: 0.5 }} aria-hidden="true"><i className="bi bi-folder-check" /></div>
            <h5 style={{ marginBottom: 4 }}>No cases in the queue</h5>
            <p style={{ fontSize: 12.5, color: 'var(--at-neutral-500)', margin: 0 }}>Contested registrations appear here as registrars raise them.</p>
          </Card.Body>
        </Card>
      )}

      {cases && cases.length > 0 && (
        <Card>
          <Table responsive hover className="mb-0">
            <thead>
              <tr>
                <th>Case</th>
                <th>Athlete</th>
                <th>Signal</th>
                <th>Score</th>
                <th>Due</th>
                <th>Status</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => {
                const sig = SIGNAL_STYLE[c.signal] || SIGNAL_STYLE.Medium;
                return (
                  <tr key={c.id}>
                    <td className="font-mono" style={{ fontSize: 11.5 }}>{c.caseRef}</td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{c.athleteName || 'Unregistered DID'}</div>
                      <div className="font-mono" style={{ fontSize: 10, color: 'var(--at-neutral-500)' }}>{c.athleteDid.slice(0, 22)}...</div>
                    </td>
                    <td><Badge style={{ background: sig.bg, color: sig.color }}>{c.signal}</Badge></td>
                    <td className="font-mono" style={{ fontSize: 12 }}>{c.score === null ? '-' : c.score.toFixed(2)}</td>
                    <td style={{ fontSize: 12 }}>{c.daysLeft === null ? '-' : c.daysLeft === 0 ? 'Overdue' : `${c.daysLeft}d`}</td>
                    <td>
                      <span className="font-mono" style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: c.status === 'open' ? 'var(--at-warning-text)' : 'var(--at-neutral-500)' }}>{c.status}</span>
                    </td>
                    <td className="text-end">
                      {c.status === 'open'
                        ? <Link to={`/decide/${c.id}`} className="btn btn-outline-primary btn-sm">Open</Link>
                        : <span style={{ fontSize: 11, color: 'var(--at-neutral-500)' }}>{c.decision}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}
    </Container>
  );
};

export default CaseListPage;
