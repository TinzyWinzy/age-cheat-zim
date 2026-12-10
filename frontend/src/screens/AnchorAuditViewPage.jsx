import React from 'react';
import { Container, Row, Col, Card, Button, Badge } from 'react-bootstrap';

const AnchorAuditViewPage = () => {
  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>Chain Anchor and Audit</h2>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>On-chain anchor · tamper-evident log · verifier proof</p>
            </div>
            <Button variant="primary" size="sm">Verify Chain</Button>
          </div>

          <Card className="shadow-sm mb-3" style={{ background: 'var(--at-success-bg)', border: '1px solid var(--at-success-border)' }}>
            <Card.Body>
              <div className="d-flex align-items-center gap-3">
                <div style={{ fontSize: 32, color: 'var(--at-success)' }} aria-hidden="true">&#9989;</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--at-success-text)' }}>Chain Integrity Verified</div>
                  <div style={{ fontSize: 11, color: 'var(--at-success-text)', marginTop: 2, opacity: 0.8 }}>
                    Head hash: 0x7a3f...c2e1 · Anchored on-chain at 14:30 · 2,847 entries
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          <Row className="g-3 mb-4">
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 10, fontSize: 14 }}>Anchor Details</h5>
                  {[
                    ['Total entries', '2,847'],
                    ['Chain head', '0x7a3f...c2e1'],
                    ['Last anchor', '14:30 (10 min ago)'],
                    ['Anchor frequency', 'Every 10 minutes'],
                    ['Integrity', 'Verified (no tampering)'],
                    ['On-chain contract', 'Soulbound NFT (ERC-721)'],
                  ].map(([k, v]) => (
                    <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 12 }}>
                      <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                      <span style={{ fontWeight: 700, color: k === 'Integrity' ? 'var(--at-success-text)' : 'var(--at-neutral-900)', fontFamily: k === 'Chain head' ? 'var(--at-font-mono)' : 'inherit', fontSize: k === 'Chain head' ? 10 : 12 }}>{v}</span>
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 10, fontSize: 14 }}>How Anchoring Works</h5>
                  <div style={{ fontSize: 12, color: 'var(--at-neutral-600)', lineHeight: 1.6 }}>
                    <p style={{ marginBottom: 8 }}>1. Every audit log entry is hash-chained: <code style={{ fontSize: 10, background: 'var(--at-neutral-100)', padding: '2px 4px', borderRadius: 4 }}>entry_n.hash = H(payload ‖ entry_&#123;n-1&#125;.hash)</code></p>
                    <p style={{ marginBottom: 8 }}>2. Every 10 minutes, the chain head hash is written on-chain to the soulbound NFT contract.</p>
                    <p style={{ marginBottom: 8 }}>3. A verifier can prove that any log excerpt matches the chain head that was published, even if the database operator is dishonest.</p>
                    <p style={{ marginBottom: 0 }}>4. This makes the "immutable audit" claim in the privacy notice truthful.</p>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 10, fontSize: 14 }}>Recent Anchor History</h5>
              <div style={{ background: 'var(--at-neutral-900)', color: 'var(--at-neutral-0)', borderRadius: 8, padding: '10px 12px', fontFamily: 'var(--at-font-mono)', fontSize: 11, whiteSpace: 'pre', overflow: 'auto' }}>
{`14:30  0x7a3f...c2e1  2,847 entries  Anchored
14:20  0x6b2e...a1f0  2,841 entries  Anchored
14:10  0x5c1d...b0e9  2,835 entries  Anchored
14:00  0x4d0c...c9d8  2,829 entries  Anchored
13:50  0x3e9b...d8c7  2,822 entries  Anchored`}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AnchorAuditViewPage;