import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert, Table } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import apiFetch from '../apiClient';

// The team passport a field operator opens at the gate. One registered
// squad, every child with status, a direct link to each individual game
// card record and to the privacy safe public eligibility check. Scanning
// the team QR lands here through /team/:id.

export default function TeamPassportPage() {
  const { id } = useParams();
  const [state, setState] = useState({ phase: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/teams/${id}`);
        if (res.status === 404) { if (!cancelled) setState({ phase: 'not-found' }); return; }
        if (!res.ok) throw new Error(`registry returned ${res.status}`);
        const data = await res.json();
        if (!cancelled) setState({ phase: 'ready', data });
      } catch (err) {
        if (!cancelled) setState({ phase: 'error', message: err.message });
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (state.phase === 'loading') {
    return <Container className="py-5 text-center"><Spinner animation="border" /><p className="mt-2">Loading team passport...</p></Container>;
  }
  if (state.phase === 'not-found') {
    return <Container className="py-5"><Alert variant="warning">No team passport matches id {id}. Check the code and try again.</Alert></Container>;
  }
  if (state.phase === 'error') {
    return <Container className="py-5"><Alert variant="danger">Team passport unavailable. {state.message}</Alert></Container>;
  }

  const team = state.data;
  const athletes = team.athletes || [];
  const teamUrl = `${window.location.origin}/team/${team.id}`;

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center">
        <Col lg={10}>
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
            <div>
              <p className="small text-muted mb-1">Team passport · {team.sport} · {team.season}</p>
              <h2 style={{ fontWeight: 800, color: 'var(--at-brand-primary)' }}>{team.name}</h2>
              <p className="text-muted mb-0">
                {[team.school_name, team.coach_name ? `Coach ${team.coach_name}` : null].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="text-center">
              <QRCodeSVG value={teamUrl} size={84} level="M" bgColor="#FFFDF9" fgColor="#0B1F3A" />
              <div className="small text-muted mt-1">Scan to reopen this passport</div>
            </div>
          </div>

          <div className="print-area">
            <Card className="shadow-sm">
              <Card.Header className="d-flex justify-content-between align-items-center">
                <strong>Registered squad ({athletes.length})</strong>
                <Button size="sm" variant="outline-primary" onClick={() => window.print()}>
                  <i className="bi bi-printer me-1"></i>Print squad sheet
                </Button>
              </Card.Header>
              <Card.Body>
                {athletes.length === 0 ? (
                  <p className="text-muted mb-0">No athletes are enrolled in this team yet.</p>
                ) : (
                  <Table responsive hover>
                    <thead>
                      <tr><th>Athlete</th><th>Date of birth</th><th>Status</th><th>Game card</th><th>Eligibility</th></tr>
                    </thead>
                    <tbody>
                      {athletes.map((a) => (
                        <tr key={a.id}>
                          <td><strong>{a.name}</strong><div className="small text-muted font-mono" style={{ wordBreak: 'break-all' }}>{a.did}</div></td>
                          <td>{a.dob}</td>
                          <td><Badge bg={a.status === 'Active' ? 'success' : 'danger'}>{a.status}</Badge></td>
                          <td><Link className="btn btn-sm btn-outline-primary" to={`/team-card/${encodeURIComponent(a.did)}`}>View card</Link></td>
                          <td><Link className="btn btn-sm btn-outline-secondary" to={`/eligibility/${encodeURIComponent(a.did)}`}>Public check</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </div>

          <p className="small text-muted mt-3">
            At the gate, scan each child individual game card QR on the Verify screen. Ineligible or revoked rows stop play and escalate to an adjudicator.
          </p>
        </Col>
      </Row>
    </Container>
  );
}
