import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';

const RegistryApiDocsPage = () => {
  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="mb-4">
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>Registry Lookup API</h2>
            <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>DHA integration · API documentation · Outcome A/B/C/D</p>
          </div>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Endpoint</h5>
              <div style={{ background: 'var(--at-neutral-900)', color: 'var(--at-neutral-0)', borderRadius: 8, padding: '10px 12px', fontFamily: 'var(--at-font-mono)', fontSize: 12, marginBottom: 8 }}>
                GET /api/registry/lookup/:certificateNumber
              </div>
              <div style={{ fontSize: 12, color: 'var(--at-neutral-600)', lineHeight: 1.5 }}>
                Looks up a birth certificate number in the DHA registry. Returns signed identity data including name, date of birth, sex, and issuing authority signature.
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Response (Outcome A)</h5>
              <div style={{ background: 'var(--at-neutral-900)', color: 'var(--at-neutral-0)', borderRadius: 8, padding: '10px 12px', fontFamily: 'var(--at-font-mono)', fontSize: 11, whiteSpace: 'pre', overflow: 'auto' }}>
{`{
  "certificate_number": "ZIM-BC-88421",
  "name": "Tendai Moyo",
  "dob": "2011-03-14",
  "sex": "Male",
  "place_of_birth": "Harare",
  "issue_date": "2011-03-20",
  "signature": "valid (DHA signing key)",
  "lookup_latency_ms": 340
}`}
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Integration Outcomes</h5>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {[
                  ['A. Signed API', 'Root of trust. Best outcome.', 'var(--at-success-bg)', 'var(--at-success-text)'],
                  ['B. Bulk extract', 'Offline copy. Slower refresh.', 'var(--at-warning-bg)', 'var(--at-warning-text)'],
                  ['C. QR only', 'Offline signature check.', 'var(--at-warning-bg)', 'var(--at-warning-text)'],
                  ['D. No cooperation', 'Human adjudication only.', 'var(--at-error-bg)', 'var(--at-error-text)'],
                ].map(([title, desc, bg, color]) => (
                  <div key={title} style={{ background: bg, borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color, marginBottom: 2 }}>{title}</div>
                    <div style={{ fontSize: 10, color, opacity: 0.8 }}>{desc}</div>
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Error Responses</h5>
              <div style={{ background: 'var(--at-neutral-900)', color: 'var(--at-neutral-0)', borderRadius: 8, padding: '10px 12px', fontFamily: 'var(--at-font-mono)', fontSize: 11, whiteSpace: 'pre', overflow: 'auto' }}>
{`404: Certificate not found in registry
429: Rate limit exceeded
503: Registry unavailable (fallback to bulk extract)
500: Internal server error`}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RegistryApiDocsPage;