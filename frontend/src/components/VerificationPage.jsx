import React, { useState } from 'react';
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Alert,
  Spinner,
  InputGroup,
  ListGroup,
  OverlayTrigger,
  Tooltip,
  Accordion,
} from 'react-bootstrap';
import API_URL from '../apiConfig';
import apiFetch from '../apiClient';
import { useCameraReadiness, useOnlineStatus } from '../hooks/usePwa';

const CameraPreflight = () => {
  const camera = useCameraReadiness();
  const messages = {
    checking: { className: 'secondary', text: 'Checking camera…', icon: 'bi-camera' },
    ready: { className: 'success', text: 'Camera ready for QR scanning.', icon: 'bi-camera-video-fill' },
    denied: {
      className: 'danger',
      text: 'Camera permission is blocked. Scanning will not work at the venue — allow camera access in your browser settings.',
      icon: 'bi-camera-video-off-fill',
    },
    unavailable: {
      className: 'warning',
      text: 'No camera available on this device. Verify by DID or QR value instead.',
      icon: 'bi-camera-video-off',
    },
  };
  const state = messages[camera] || messages.checking;
  return (
    <div className={`text-${state.className} small mb-3`} role="status">
      <i className={`bi ${state.icon} me-1`} />
      {state.text}
    </div>
  );
};

const VerificationPage = () => {
  const [did, setDid] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(null);
  const [stale, setStale] = useState(null);
  const online = useOnlineStatus();

  const handleVerify = async (e) => {
    e.preventDefault();
    setMessage(null);
    setVerificationResult(null);
    setStale(null);
    setConsentError(null);
    if (!consent) {
      setConsentError('You must consent to the Privacy Policy to verify.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    if (!did) {
      setMessage({ type: 'warning', text: 'Please enter a DID to verify.' });
      setIsLoading(false);
      return;
    }

    try {
      const response = await apiFetch(`/verify/${did}`);
      const result = await response.json();

      if (response.ok) {
        setVerificationResult(result);
        setMessage(null);
        // A cached response is served by the service worker when the network is
        // unreachable. Its age determines whether the official may trust it.
        const age = response.headers.get('date')
          ? (Date.now() - new Date(response.headers.get('date')).getTime()) / 1000
          : null;
        setStale(
          age !== null && age > 30
            ? {
                at: new Date(response.headers.get('date')).toLocaleString(),
                ageLabel: age > 3600 ? `${Math.floor(age / 3600)}h` : `${Math.floor(age / 60)}m`,
              }
            : null
        );
      } else if (response.status === 503) {
        setVerificationResult(null);
        setMessage({ type: 'danger', text: 'No network and this credential is not cached on this device. Verify by another means or reconnect.' });
      } else {
        setVerificationResult(null);
        setMessage({ type: 'danger', text: result.message || 'Verification failed.' });
      }
    } catch (error) {
      console.error('Verification error:', error);
      setMessage({ type: 'danger', text: 'An unexpected error occurred.' });
    } finally {
      setIsLoading(false);
    }
  };
  
  const renderResult = () => {
    if (!verificationResult && !message) return null;

    if (message && message.type === 'danger') {
      return (
        <Card className="mt-4 shadow-sm" style={{ border: '1px solid var(--at-error-border)' }}>
          <Card.Header style={{ background: 'var(--at-error)', color: 'var(--at-neutral-0)' }}>
            <h5 className="mb-0">
              <i className="bi bi-x-octagon-fill me-2"></i>Verification Failed
            </h5>
          </Card.Header>
          <Card.Body>
            <Alert variant="danger" className="mb-0" style={{ background: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: '1px solid var(--at-error-border)' }}>{message.text}</Alert>
          </Card.Body>
        </Card>
      );
    }

    if (verificationResult) {
      // Determine badge color
      let badgeVariant = 'bg-success';
      if (verificationResult.eligibility === 'Ineligible') badgeVariant = 'bg-danger';
      if (verificationResult.eligibility === 'Revoked') badgeVariant = 'bg-danger';
      return (
        <>
          {stale && (
            <Alert variant="warning" className="mt-4" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: '1px solid var(--at-warning-border)' }}>
              <i className="bi bi-clock-history me-2" />
              <strong>Stale record.</strong> This result came from an offline copy captured {stale.ageLabel} ago
              ({stale.at}). Revocations since then will not be reflected — re-verify when you have a signal.
            </Alert>
          )}
          <Card className="mt-4 shadow-sm" style={{ border: '1px solid var(--at-info-border)' }}>
          <Card.Header style={{ background: 'var(--at-info)', color: 'var(--at-neutral-0)' }}>
            <h5 className="mb-0">
              <i className="bi bi-patch-check-fill me-2"></i>Credential Verified
            </h5>
          </Card.Header>
          <Card.Body style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}>
            <ListGroup variant="flush">
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}><strong>Name:</strong> {verificationResult.name}</ListGroup.Item>
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}><strong>Age:</strong> {verificationResult.age}</ListGroup.Item>
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}><strong>Date of Birth:</strong> {new Date(verificationResult.dob).toLocaleDateString()}</ListGroup.Item>
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}><strong>Sport:</strong> {verificationResult.sport}</ListGroup.Item>
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}><strong>Eligibility Status:</strong> {' '}
                <span className={`badge ${badgeVariant} ms-2`} style={{ fontSize: '1em' }}>
                  {verificationResult.eligibility}
                </span>
                {verificationResult.eligibility === 'Eligible' && (
                  <div className="mt-2" style={{ color: 'var(--at-success)' }}>
                    <i className="bi bi-patch-check-fill me-1"></i>
                    This athlete's age and identity are verified and compliant with national policy.
                  </div>
                )}
                {verificationResult.eligibility === 'Ineligible' && (
                  <div className="mt-2" style={{ color: 'var(--at-error-text)' }}>
                    <i className="bi bi-x-octagon-fill me-1"></i>
                    This credential is ineligible. Please check the details or contact an official.
                  </div>
                )}
                {verificationResult.eligibility === 'Revoked' && verificationResult.revocationReason && (
                  <div className="mt-2" style={{ color: 'var(--at-error-text)' }}>
                    <i className="bi bi-exclamation-triangle-fill me-1"></i>
                    <strong>Revocation Reason:</strong> {verificationResult.revocationReason}
                  </div>
                )}
              </ListGroup.Item>
              <ListGroup.Item style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }} className="text-muted">
                <small><strong style={{ color: 'var(--at-info)' }}>DID:</strong> <code style={{ background: 'var(--at-neutral-100)', padding: '2px 6px', borderRadius: '4px', color: 'var(--at-info-text)' }}>{verificationResult.did}</code></small>
              </ListGroup.Item>
            </ListGroup>
          </Card.Body>
        </Card>
        </>
      );
    }
    
    return null;
  };

  if (isLoading) {
    return (
      <div className="text-center py-5" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
        <Spinner animation="border" style={{ color: 'var(--at-info)' }} />
        <p className="mt-2" style={{ color: 'var(--at-info)' }}>Loading Verification...</p>
      </div>
    );
  }

  return (
    <Container className="my-5 py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow-sm" style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)', border: '1px solid var(--at-info-border)' }}>
            <Card.Header as="h3" className="text-center" style={{ background: 'var(--at-info)', color: 'var(--at-neutral-0)' }}>
              <i className="bi bi-search me-2"></i> Verify Athlete Credential
            </Card.Header>
            <Card.Body className="p-4">
              <p className="text-center text-muted mb-4">
                Instantly verify an athlete's age and status using their Digital ID.
              </p>
              {!online && (
                <Alert variant="warning" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: '1px solid var(--at-warning-border)' }}>
                  <i className="bi bi-wifi-off me-2" />
                  You are offline. Only credentials already loaded on this device can be verified, and the
                  results will be marked stale.
                </Alert>
              )}
              <CameraPreflight />
              <Form onSubmit={handleVerify}>
                <InputGroup className="mb-3">
                  <OverlayTrigger
                    placement="right"
                    overlay={<Tooltip id="did-tooltip">A Decentralized Identifier (DID) is a digital ID you control, secured by blockchain. Enter or scan the athlete's DID to verify their credential.</Tooltip>}
                  >
                    <Form.Control
                      size="lg"
                      type="text"
                      id="did"
                      value={did}
                      onChange={(e) => setDid(e.target.value)}
                      placeholder="did:key:..."
                      aria-label="Athlete's Digital ID"
                      required
                      style={{ zIndex: 2 }}
                    />
                  </OverlayTrigger>
                  <Button variant="primary" type="submit" size="lg" disabled={isLoading || !consent} style={{ fontWeight: 600 }}>
                    {isLoading ? (
                      <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" style={{ color: 'var(--at-error)' }} />
                    ) : (
                      <i className="bi bi-search"></i>
                    )}
                  </Button>
                </InputGroup>
                <Form.Group className="mb-3" controlId="consentCheckbox">
                  <Form.Check
                    type="checkbox"
                    label={<span>I consent to the processing of this DID according to the <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--at-info)' }}>Privacy Policy</a>.</span>}
                    checked={consent}
                    onChange={e => setConsent(e.target.checked)}
                    required
                  />
                  {consentError && <div style={{ color: 'var(--at-error-text)' }} className="mt-2">{consentError}</div>}
                </Form.Group>
              </Form>

              {message && message.type === 'warning' && (
                  <Alert variant="warning" className="mt-3" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: '1px solid var(--at-warning-border)' }}>
                      {message.text}
                  </Alert>
              )}

            </Card.Body>
          </Card>
          {renderResult()}
          <Accordion className="mt-4" defaultActiveKey="0">
            <Accordion.Item eventKey="0">
              <Accordion.Header>How It Works</Accordion.Header>
              <Accordion.Body>
                <ul>
                  <li><strong>Blockchain Security:</strong> Every athlete receives a tamper-proof digital ID (DID) and verifiable credential, cryptographically signed and stored on IPFS.</li>
                  <li><strong>Biometric Uniqueness:</strong> Your selfie is converted to a secure biometric hash—no raw images are stored. This prevents duplicate or fraudulent registrations.</li>
                  <li><strong>Audit Logs:</strong> All verifications, issuances, and revocations are immutably logged for transparency and compliance.</li>
                  <li><strong>Privacy First:</strong> Only authorized officials can access your data, and all sensitive information is encrypted.</li>
                </ul>
              </Accordion.Body>
            </Accordion.Item>
          </Accordion>
        </Col>
      </Row>
    </Container>
  );
};

export default VerificationPage; 