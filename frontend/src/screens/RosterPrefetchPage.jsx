import React, { useState } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';

const RosterPrefetchPage = () => {
  const [selectedFixture, setSelectedFixture] = useState('mbare-glenview');

  const cachedRosters = [
    { name: 'Mbare vs Glen View', athletes: 22, synced: '09:14', status: 'Cached', expires: '14 Mar' },
    { name: 'Harare Derby U-15', athletes: 18, synced: '10 Mar', status: 'Stale', expires: 'Expired' },
  ];

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh', maxWidth: 480 }}>
      <Row className="justify-content-center">
        <Col>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>Roster Pre-fetch</h2>
          <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', marginBottom: 16, lineHeight: 1.5 }}>
            Download a signed roster bundle before the tournament.
          </p>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Select fixture</div>
              <div style={{ fontSize: 12, color: 'var(--at-neutral-500)', marginBottom: 12 }}>Download a signed roster bundle before the tournament.</div>
              <select
                className="form-select mb-3"
                value={selectedFixture}
                onChange={(e) => setSelectedFixture(e.target.value)}
                style={{ fontSize: 13, fontWeight: 600 }}
              >
                <option value="mbare-glenview">Mbare HS vs Glen View HS · 14 Mar</option>
                <option value="harare-derby">Harare Derby U-15 · 15 Mar</option>
                <option value="national-finals">National Finals · 20 Mar</option>
              </select>

              <div style={{ background: 'var(--at-neutral-50)', borderRadius: 10, padding: 12, marginBottom: 12 }}>
                {[
                  ['Athletes', '22'],
                  ['Revocation epoch', '2026-03-12T14:00Z'],
                  ['Bundle size', '48 KB'],
                  ['Signature', 'Valid (server key)'],
                ].map(([k, v]) => (
                  <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-200)', fontSize: 12 }}>
                    <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                    <span style={{ fontWeight: 700, color: k === 'Signature' ? 'var(--at-success-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                  </div>
                ))}
              </div>
              <Button variant="primary" className="w-100">Download signed roster</Button>
            </Card.Body>
          </Card>

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Cached Rosters</h5>
              {cachedRosters.map((r) => (
                <div key={r.name} style={{
                  background: r.status === 'Cached' ? 'var(--at-success-bg)' : 'var(--at-neutral-50)',
                  border: `1px solid ${r.status === 'Cached' ? 'var(--at-success-border)' : 'var(--at-neutral-200)'}`,
                  borderRadius: 10, padding: '10px 12px', marginBottom: 8,
                }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{r.name}</span>
                    <span style={{
                      fontSize: 10, fontWeight: 700,
                      background: r.status === 'Cached' ? 'var(--at-success-bg)' : 'var(--at-warning-bg)',
                      color: r.status === 'Cached' ? 'var(--at-success-text)' : 'var(--at-warning-text)',
                      padding: '3px 8px', borderRadius: 6,
                    }}>
                      {r.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--at-neutral-500)', marginTop: 4 }}>
                    {r.athletes} athletes &middot; synced {r.synced} &middot; expires {r.expires}
                  </div>
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RosterPrefetchPage;