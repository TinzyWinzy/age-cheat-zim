import React, { useState } from 'react';
import { Container, Row, Col, Card, Button, Form, Alert, Spinner } from 'react-bootstrap';
import apiFetch from '../apiClient';

const AppealSubmissionPage = () => {
  const [formData, setFormData] = useState({ reason: '', evidence: '', contactEmail: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiFetch('/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: formData.reason,
          evidence: formData.evidence,
          contactEmail: formData.contactEmail,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error?.message || 'Your appeal could not be submitted. Please try again.');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Your appeal could not be submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh', maxWidth: 480 }}>
      <Row className="justify-content-center">
        <Col>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>Submit Appeal</h2>
          <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', marginBottom: 16, lineHeight: 1.5 }}>
            You have 14 days from the decision date to submit an appeal with supporting evidence.
          </p>

          {error && (
            <Alert variant="danger" style={{ background: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: '1px solid var(--at-error-border)', fontSize: 12 }}>
              {error}
            </Alert>
          )}

          {submitted ? (
            <Card className="shadow-sm" style={{ background: 'var(--at-success-bg)', border: '1px solid var(--at-success-border)' }}>
              <Card.Body style={{ textAlign: 'center', padding: 24 }}>
                <div style={{ fontSize: 48, marginBottom: 8, color: 'var(--at-success)' }} aria-hidden="true">&#10003;</div>
                <h5 style={{ fontWeight: 800, color: 'var(--at-success-text)', marginBottom: 4 }}>Appeal Submitted</h5>
                <p style={{ fontSize: 12, color: 'var(--at-success-text)', marginBottom: 0 }}>Your appeal has been received. You will be notified when a decision is made.</p>
              </Card.Body>
            </Card>
          ) : (
            <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Reason for Appeal</Form.Label>
                    <Form.Select value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} required>
                      <option value="">Select reason</option>
                      <option value="incorrect-match">Incorrect identity match</option>
                      <option value="wrong-document">Document misread</option>
                      <option value="guardian-error">Guardian verification error</option>
                      <option value="other">Other</option>
                    </Form.Select>
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Supporting Evidence</Form.Label>
                    <Form.Control as="textarea" rows={4} placeholder="Describe your appeal and attach supporting documents..." value={formData.evidence} onChange={(e) => setFormData({ ...formData, evidence: e.target.value })} required />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Contact Email</Form.Label>
                    <Form.Control type="email" placeholder="guardian@email.com" value={formData.contactEmail} onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })} required />
                  </Form.Group>
                  <div style={{ background: 'var(--at-warning-bg)', border: '1px solid var(--at-warning-border)', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 11, color: 'var(--at-warning-text)', lineHeight: 1.5 }}>
                    &#9888; Appeals must be submitted within 14 days of the decision. Evidence should include birth certificate, school records, or other supporting documents.
                  </div>
                  <Button variant="primary" type="submit" className="w-100" disabled={submitting}>
                    {submitting ? (<><Spinner animation="border" size="sm" className="me-2" />Submitting...</>) : 'Submit Appeal'}
                  </Button>
                </Form>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default AppealSubmissionPage;
