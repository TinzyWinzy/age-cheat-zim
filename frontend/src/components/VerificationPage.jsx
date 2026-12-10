import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { useNavigate } from 'react-router-dom';
import { parseScannedValue, parseTeamId, parseJwtClaims } from '../utils/scanValue';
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
  const navigate = useNavigate();
  const [did, setDid] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(null);
  const [stale, setStale] = useState(null);
  const online = useOnlineStatus();

  // QR scanning state. The camera stream lives in refs so the scan loop
  // never triggers re-renders, and cleanup always stops the tracks.
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [scannedClaims, setScannedClaims] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopScan = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => () => stopScan(), []);

  const startScan = async (mode = facingMode) => {
    setScanError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode } });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
      const tick = () => {
        if (!streamRef.current) return;
        if (!videoRef.current || !canvasRef.current) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        const video = videoRef.current;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data) {
            const claims = parseJwtClaims(code.data);
            if (claims) setScannedClaims(claims);
            const scannedTeamId = parseTeamId(code.data);
            if (scannedTeamId) {
              stopScan();
              navigate(`/team/${scannedTeamId}`);
              return;
            }
            const parsed = parseScannedValue(code.data);
            if (parsed) {
              setDid(parsed);
              stopScan();
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setScanError('Camera unavailable or blocked. Type or paste the DID instead, or allow camera access and try again.');
    }
  };

  // Document tamper check state. The presented certificate is hashed in
  // the same way as at enrolment and compared with the stored hash.
  const [docFile, setDocFile] = useState(null);
  const [docResult, setDocResult] = useState(null);
  const [docChecking, setDocChecking] = useState(false);

  const handleDocumentCheck = async () => {
    if (!did || !docFile) return;
    setDocChecking(true);
    setDocResult(null);
    try {
      const body = new FormData();
      body.append('did', did);
      body.append('document', docFile);
      const response = await apiFetch('/document-check', { method: 'POST', body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDocResult({ error: data.error?.message || 'Document check failed. Please try again.' });
      } else {
        setDocResult(data);
      }
    } catch (err) {
      setDocResult({ error: 'Document check could not reach the registry. Please try again.' });
    } finally {
      setDocChecking(false);
    }
  };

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
              {scanning ? (
                <div className="mb-3">
                  <div style={{ position: 'relative' }}>
                    <video ref={videoRef} playsInline muted className="w-100 rounded" aria-label="QR scanner camera preview" />
                    <div aria-hidden="true" style={{ position: 'absolute', inset: '18% 22%', pointerEvents: 'none' }}>
                      <span style={{ position: 'absolute', top: 0, left: 0, width: '26px', height: '26px', borderTop: '3px solid #fff', borderLeft: '3px solid #fff' }} />
                      <span style={{ position: 'absolute', top: 0, right: 0, width: '26px', height: '26px', borderTop: '3px solid #fff', borderRight: '3px solid #fff' }} />
                      <span style={{ position: 'absolute', bottom: 0, left: 0, width: '26px', height: '26px', borderBottom: '3px solid #fff', borderLeft: '3px solid #fff' }} />
                      <span style={{ position: 'absolute', bottom: 0, right: 0, width: '26px', height: '26px', borderBottom: '3px solid #fff', borderRight: '3px solid #fff' }} />
                    </div>
                  </div>
                  <canvas ref={canvasRef} className="d-none" />
                  <div className="d-flex justify-content-between align-items-center mt-2 flex-wrap gap-2">
                    <span className="small text-muted">Fit the whole QR inside the corners. Steady light helps.</span>
                    <span className="d-flex gap-2">
                      <Button variant="outline-secondary" size="sm" onClick={() => { const next = facingMode === 'environment' ? 'user' : 'environment'; setFacingMode(next); stopScan(); startScan(next); }}>
                        <i className="bi bi-camera-video me-1"></i>Flip camera
                      </Button>
                      <Button variant="outline-danger" size="sm" onClick={stopScan}>Stop scan</Button>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mb-3">
                  <Button variant="success" onClick={startScan} className="w-100">
                    <i className="bi bi-qr-code-scan me-2"></i>Scan team card QR
                  </Button>
                  {scanError && <Alert variant="warning" className="mt-2 mb-0">{scanError}</Alert>}
                </div>
              )}
              {scannedClaims && (
                <Alert variant="info" className="mb-3">
                  <strong>Credential QR read offline.</strong>{' '}
                  {[scannedClaims.name, scannedClaims.dob ? `Born ${scannedClaims.dob}` : null, scannedClaims.sport].filter(Boolean).join(' · ')}
                  <div className="small mt-1" style={{ wordBreak: 'break-all' }}>{scannedClaims.did}</div>
                  <div className="small">Tick consent and verify to confirm this against the live registry before attesting.</div>
                </Alert>
              )}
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

              <div className="border-top pt-3 mt-1">
                <h6 className="mb-2"><i className="bi bi-file-earmark-check me-2"></i>Birth certificate tamper check</h6>
                <p className="small text-muted mb-2">
                  Hash this presented document and compare it with the encrypted document stored at enrolment.
                  Any altered byte produces a different hash and a mismatch verdict.
                </p>
                <Form.Group className="mb-2">
                  <Form.Control
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => { setDocFile(e.target.files?.[0] || null); setDocResult(null); }}
                    aria-label="Presented birth certificate"
                  />
                </Form.Group>
                <Button variant="outline-primary" size="sm" onClick={handleDocumentCheck} disabled={!did || !docFile || docChecking}>
                  {docChecking ? (<><Spinner animation="border" size="sm" className="me-2" />Checking...</>) : 'Check document against registry'}
                </Button>
                {!did && <div className="small text-muted mt-2">Verify or enter a DID above first, then present the document.</div>}
                {docResult?.error && <Alert variant="danger" className="mt-3 mb-0">{docResult.error}</Alert>}
                {docResult && !docResult.error && (
                  <Alert variant={docResult.match ? 'success' : 'danger'} className="mt-3 mb-0">
                    <strong>{docResult.match ? 'MATCH. Document is identical to the enrolment record.' : 'MISMATCH. This document differs from the enrolment record. Treat as tampered until a registrar reviews it.'}</strong>
                    <div className="small mt-2" style={{ wordBreak: 'break-all' }}>
                      Presented {docResult.presentedHash}<br />
                      Stored {docResult.storedHash || 'none on record'}
                    </div>
                  </Alert>
                )}
              </div>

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
                  <li><strong>Verifiable Credential:</strong> Every athlete receives a tamper-evident digital ID (DID) and a signed verifiable credential. The birth certificate is stored encrypted under its content hash, so presenting an altered document hashes differently and fails the tamper check.</li>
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