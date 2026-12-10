import React, { useState } from 'react';
import { Container, Row, Col, Card, Button, Form } from 'react-bootstrap';

const DecisiveSignalFreezePage = () => {
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState('');

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center">
        <Col md={10} lg={8}>
          <Card className="shadow-sm mb-3" style={{ background: 'var(--at-error-bg)', border: '1px solid var(--at-error-border)' }}>
            <Card.Body style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 48, marginBottom: 8, color: 'var(--at-error)' }} aria-hidden="true">&#128683;</div>
              <h4 style={{ fontWeight: 800, color: 'var(--at-error-text)', marginBottom: 4 }}>Decisive Signal Detected</h4>
              <p style={{ fontSize: 13, color: 'var(--at-error-text)', marginBottom: 0, lineHeight: 1.5 }}>
                This enrolment has a decisive fraud signal. The case must be frozen for dual-control review.
              </p>
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Athlete Details</h5>
              {[
                ['Athlete', 'T. Moyo'],
                ['School', 'Mbare HS'],
                ['Registrar', 'J. Dube'],
                ['Risk score', '92 (decisive)'],
                ['Decisive signal', 'Certificate number already registered'],
              ].map(([k, v]) => (
                <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                  <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                  <span style={{ fontWeight: 700, color: k === 'Risk score' || k === 'Decisive signal' ? 'var(--at-error-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                </div>
              ))}
            </Card.Body>
          </Card>

          <Card className="shadow-sm mb-3" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Freeze Case</h5>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Reason Code</Form.Label>
                <Form.Select value={reason} onChange={(e) => setReason(e.target.value)} required>
                  <option value="">Select reason</option>
                  <option value="duplicate-cert">Duplicate certificate number</option>
                  <option value="dob-mismatch">DOB mismatch with registry</option>
                  <option value="forged-document">Forged document detected</option>
                  <option value="identity-fraud">Identity fraud confirmed</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Evidence Reference</Form.Label>
                <Form.Control type="text" placeholder="Case ref, document ID, or URL" value={evidence} onChange={(e) => setEvidence(e.target.value)} required />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Justification (minimum 50 characters)</Form.Label>
                <Form.Control as="textarea" rows={4} placeholder="Explain why this case must be frozen..." required />
              </Form.Group>
              <div style={{ background: 'var(--at-error-bg)', border: '1px solid var(--at-error-border)', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 11, color: 'var(--at-error-text)', lineHeight: 1.5 }}>
                &#9888; This action freezes the enrolment. The athlete and guardian will be notified. Dual-control review is required to proceed. The registrar cannot issue a credential.
              </div>
              <div className="d-flex gap-2">
                <Button variant="danger" className="flex-grow-1">Freeze Case</Button>
                <Button variant="ghost" style={{ background: 'var(--at-neutral-100)', color: 'var(--at-neutral-700)' }}>Cancel</Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default DecisiveSignalFreezePage;