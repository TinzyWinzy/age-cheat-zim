import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';

const OfflineQueuePage = () => {
  const queued = [
    { name: 'T. Moyo', did: 'did:ethr:0x4a...9f2c', time: '14:32', result: 'Eligible · U-15' },
    { name: 'K. Sibanda', did: 'did:ethr:0x7b...3e1a', time: '14:28', result: 'Ineligible · over age band' },
    { name: 'R. Ncube', did: 'did:ethr:0x9d...1f7b', time: '14:15', result: 'Not on roster' },
  ];

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh', maxWidth: 480 }}>
      <Row className="justify-content-center">
        <Col>
          <div style={{ background: 'var(--at-warning-bg)', border: '1px solid var(--at-warning-border)', borderRadius: 12, padding: '12px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }} aria-hidden="true">&#128244;</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--at-warning-text)' }}>Offline · 3 queued</div>
              <div style={{ fontSize: 11, color: 'var(--at-warning-text)', marginTop: 2, opacity: 0.8 }}>Will sync automatically on reconnect</div>
            </div>
          </div>

          <h5 style={{ fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.6px', fontSize: 12, marginBottom: 12 }}>Queued Verifications</h5>

          {queued.map((q) => (
            <Card key={q.did} className="shadow-sm mb-2" style={{ border: '1px solid var(--at-neutral-200)', padding: '12px 14px' }}>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span style={{ fontSize: 13, fontWeight: 700 }}>{q.name}</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--at-warning-text)', background: 'var(--at-warning-bg)', padding: '3px 8px', borderRadius: 6 }}>Pending sync</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--at-neutral-500)' }}>{q.did} · {q.time} · signed with device key</div>
              <div style={{ fontSize: 11, color: 'var(--at-neutral-500)', marginTop: 2 }}>Result cached: {q.result}</div>
            </Card>
          ))}

          <Card className="shadow-sm mt-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Sync Status</h5>
              {[
                ['Device key', 'Active'],
                ['Last sync', '12:18 today'],
                ['Queued items', '3'],
                ['Chain anchor', 'Pending'],
              ].map(([k, v]) => (
                <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                  <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                  <span style={{ fontWeight: 700, color: k === 'Device key' ? 'var(--at-success-text)' : k === 'Chain anchor' ? 'var(--at-warning-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                </div>
              ))}
              <Button variant="primary" className="w-100 mt-3">Sync now (when online)</Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default OfflineQueuePage;