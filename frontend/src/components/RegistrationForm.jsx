import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Alert,
  Spinner,
  ProgressBar,
  OverlayTrigger,
  Tooltip,
} from 'react-bootstrap';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import API_URL from '../apiConfig';
import apiFetch from '../apiClient';
import { detectFaceFromFile } from '../faceDetection';
import GameCard from './GameCard';

const RegistrationForm = () => {
  const [schools, setSchools] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    gender: 'Male',
    school_id: '',
    sport: 'Soccer',
    guardianName: '',
  });
  const [files, setFiles] = useState({
    birthCertificate: null,
    selfie: null,
  });
  const [message, setMessage] = useState(null);
  const [registrationResult, setRegistrationResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(null);
  const [step, setStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  // Live enrolment feedback. The face is evaluated the moment a photo is
  // chosen so a bad upload is caught at the desk instead of after the
  // registrar fills the whole form, and the document fingerprint shown
  // here is the same content hash the tamper check verifies later.
  const [facePreview, setFacePreview] = useState(null);
  const [faceStatus, setFaceStatus] = useState({ kind: 'idle', score: null, message: '' });
  const [faceEmbedding, setFaceEmbedding] = useState(null);
  const [docFingerprint, setDocFingerprint] = useState(null);

  // The wizard advances as the official completes each block; the progress bar
  // reads from `step`, so it must be driven by the form's own completeness.
  useEffect(() => {
    if (!formData.name || !formData.dob || !formData.school_id) {
      setStep(1);
    } else if (!files.birthCertificate || !files.selfie) {
      setStep(2);
    } else {
      setStep(3);
    }
  }, [formData.name, formData.dob, formData.school_id, files.birthCertificate, files.selfie]);

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        const response = await apiFetch('/schools');
        if (response.ok) {
          const data = await response.json();
          setSchools(data);
        } else {
          setMessage({ type: 'danger', text: 'Failed to load schools.' });
        }
      } catch (error) {
        console.error('Failed to fetch schools:', error);
        setMessage({ type: 'danger', text: 'System unavailable: Could not load schools.' });
      }
    };
    fetchSchools();
  }, []);

  const handleTextChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setFiles({ ...files, [e.target.name]: file });
    if (!file) return;

    if (e.target.name === 'selfie') {
      if (facePreview) URL.revokeObjectURL(facePreview);
      setFacePreview(URL.createObjectURL(file));
      setFaceEmbedding(null);
      setFaceStatus({ kind: 'checking', score: null, message: 'Reading face in your browser. The photo never leaves this device.' });
      try {
        const result = await detectFaceFromFile(file);
        setFaceEmbedding(result.embedding);
        setFaceStatus({
          kind: 'ok',
          score: result.detection?.score ?? null,
          message: 'Face found. Only a biometric embedding will be sent for registration.',
        });
      } catch (err) {
        setFaceStatus({ kind: 'fail', score: null, message: `No usable face in this photo (${err.message}). Choose a front facing, well lit photo and try again.` });
      }
    }

    if (e.target.name === 'birthCertificate') {
      try {
        const bytes = await file.arrayBuffer();
        const digest = await crypto.subtle.digest('SHA-512', bytes);
        const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
        setDocFingerprint(hex);
      } catch {
        setDocFingerprint(null);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setRegistrationResult(null);
    setConsentError(null);
    if (!consent) {
      setConsentError('You must consent to the Privacy Policy to register.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    // Extract face embedding client-side (raw image never leaves device).
    // Reuse the embedding from the live preview when the photo has not
    // changed since it was evaluated.
    let embedding = faceEmbedding;
    if (!embedding) {
      try {
        const faceResult = await detectFaceFromFile(files.selfie);
        embedding = faceResult.embedding;
        setFaceEmbedding(embedding);
      } catch (err) {
        setMessage({ type: 'danger', text: 'Face detection failed: ' + err.message });
        setIsLoading(false);
        return;
      }
    }

    const data = new FormData();
    for (const key in formData) {
      data.append(key, formData[key]);
    }
    data.append('birthCertificate', files.birthCertificate);
    // Send embedding as JSON string (not the raw image)
    data.append('embedding', JSON.stringify(embedding));
    if (formData.guardianName) {
      data.append('consentGrantedBy', formData.guardianName);
    }

    try {
      const response = await apiFetch('/register-athlete', {
        method: 'POST',
        body: data,
      });

      const result = await response.json();

      if (response.ok) {
        setRegistrationResult(result);
        setFormData({ name: '', dob: '', gender: 'Male', school_id: '', sport: 'Soccer', guardianName: '' });
        setFiles({ birthCertificate: null, selfie: null });
        e.target.reset();
        setShowSuccess(true);
      } else {
        if (response.status === 409) {
          setMessage({ type: 'danger', text: result.message });
        } else {
          setMessage({ type: 'danger', text: result.message || 'An error occurred.', detail: result.detail });
        }
      }
    } catch (error) {
      console.error('Submission error:', error);
      setMessage({ type: 'danger', text: 'An unexpected error occurred during submission.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Progress bar info
  const stepLabels = [
    'Enter Details',
    'Upload Documents',
    'Review & Submit',
  ];

  return (
    <Container className="my-5">
      <Row className="justify-content-center">
        <Col md={10} lg={8}>
          <Card className="shadow-sm" style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)', border: '1px solid var(--at-info-border)' }}>
            <Card.Header as="h3" className="text-center" style={{ background: 'var(--at-info)', color: 'var(--at-neutral-0)' }}>
              <i className="bi bi-person-fill me-2"></i> Athlete Registration
            </Card.Header>
            <Card.Body className="p-4">
              <div className="text-center mb-4">
                <h4 className="card-title mb-1 text-neon-blue">Create a Secure Digital Identity</h4>
                <p className="text-muted">
                  Register an athlete to generate a tamper-proof digital ID on the blockchain.
                </p>
              </div>

              {message && (
                <Alert className={message.type === 'success' ? '' : ''} style={message.type === 'success' ? { background: 'var(--at-success-bg)', color: 'var(--at-success-text)', border: '1px solid var(--at-success-border)' } : { background: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: '1px solid var(--at-error-border)' }}>
                  {message.text}
                  {message.detail && (
                    <details className="mt-2">
                      <summary>Details (for developers)</summary>
                      <pre className="mb-0">{message.detail}</pre>
                    </details>
                  )}
                </Alert>
              )}

              {registrationResult && (
                <Alert variant="success" className="text-center" style={{ background: 'var(--at-success-bg)', color: 'var(--at-success-text)', border: '1px solid var(--at-success-border)' }}>
                  <Alert.Heading>
                    <i className="bi bi-check-circle-fill me-2 text-neon-blue"></i>Registration Complete!
                  </Alert.Heading>
                  <p>The athlete's digital identity has been created successfully.</p>
                  <hr />
                  <div className="d-flex flex-column flex-md-row justify-content-center align-items-center">
                    <div className="p-2 border rounded me-md-3 mb-3 mb-md-0 bg-white border-neon-blue">
                      <QRCode value={registrationResult.vc_jwt || registrationResult.did} size={140} />
                      <div className="mt-2" style={{ color: 'var(--at-neutral-500)', fontSize: '0.95em' }}>
                        <i className="bi bi-info-circle me-1"></i>
                        This QR encodes the full Verifiable Credential and can be scanned & verified offline.
                      </div>
                    </div>
                    <div className="text-start">
                      <p className="mb-2">
                        <strong style={{ color: 'var(--at-info)' }}>Athlete DID:</strong>
                      </p>
                      <code className="d-block p-2 rounded mb-3" style={{ background: 'var(--at-neutral-100)', wordBreak: 'break-all', color: 'var(--at-info-text)' }}>
                        {registrationResult.did}
                      </code>
                      <p className="mb-2">
                        <strong style={{ color: 'var(--at-info)' }}>Proof (IPFS Hash):</strong>
                      </p>
                      <code className="d-block p-2 rounded" style={{ background: 'var(--at-neutral-100)', wordBreak: 'break-all', color: 'var(--at-info-text)' }}>
                        {registrationResult.ipfs_hash}
                      </code>
                    </div>
                  </div>
                  <div className="d-flex flex-column align-items-center gap-2 mt-3">
                    <div className="print-area" style={{ display: 'flex', justifyContent: 'center' }}>
                      <GameCard
                        athlete={registrationResult}
                        schoolName={schools.find((s) => String(s.id) === String(registrationResult.school_id))?.name}
                      />
                    </div>
                    <div className="d-flex gap-2">
                      <Button variant="primary" size="sm" onClick={() => window.print()}>
                        <i className="bi bi-printer me-1"></i>Print game card
                      </Button>
                      <a className="btn btn-outline-secondary btn-sm" href={`/team-card/${encodeURIComponent(registrationResult.did || '')}`} target="_blank" rel="noreferrer">
                        Open live record
                      </a>
                    </div>
                    <div className="small text-muted">Print this card for the athlete. Officials scan the QR at the gate and see the live registry record.</div>
                  </div>
                </Alert>
              )}

              <ProgressBar now={step * 33.33} label={stepLabels[step - 1]} className="mb-4" style={{ height: '1.5rem', fontWeight: 600 }} />

              <Form onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Full Name
                        <OverlayTrigger placement="right" overlay={<Tooltip>Enter the athlete's legal name as on their birth certificate.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Control type="text" name="name" value={formData.name} onChange={handleTextChange} required />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Date of Birth
                        <OverlayTrigger placement="right" overlay={<Tooltip>Your date of birth is cryptographically verified to prevent age fraud.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Control type="date" name="dob" value={formData.dob} onChange={handleTextChange} required />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Gender
                        <OverlayTrigger placement="right" overlay={<Tooltip>Gender is used for eligibility and compliance with sports policy.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Select name="gender" value={formData.gender} onChange={handleTextChange} required>
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        School
                        <OverlayTrigger placement="right" overlay={<Tooltip>Select the school registered with the Ministry of Education.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Select name="school_id" value={formData.school_id} onChange={handleTextChange} required>
                        <option value="">Select School</option>
                        {schools.map((school) => (
                          <option key={school.id} value={school.id}>{school.name}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Sport
                        <OverlayTrigger placement="right" overlay={<Tooltip>Choose the sport for which the athlete is registering.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Control type="text" name="sport" value={formData.sport} onChange={handleTextChange} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Selfie Upload
                        <OverlayTrigger placement="right" overlay={<Tooltip>Your photo is converted to a secure biometric hash—no raw images are stored.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Control type="file" name="selfie" accept="image/*" onChange={handleFileChange} required />
                      {facePreview && (
                        <div className="d-flex align-items-center gap-2 mt-2">
                          <img src={facePreview} alt="Selected athlete photo preview" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px' }} />
                          <div className="small">
                            {faceStatus.kind === 'checking' && <span className="text-info"><Spinner animation="border" size="sm" className="me-1" />{faceStatus.message}</span>}
                            {faceStatus.kind === 'ok' && (
                              <span className="text-success">
                                <i className="bi bi-check-circle-fill me-1"></i>
                                Face ready{faceStatus.score !== null ? ` (confidence ${Math.round(faceStatus.score * 100)}%)` : ''}. {faceStatus.message}
                              </span>
                            )}
                            {faceStatus.kind === 'fail' && <span className="text-danger">{faceStatus.message}</span>}
                          </div>
                        </div>
                      )}
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Birth Certificate Upload
                        <OverlayTrigger placement="right" overlay={<Tooltip>Only authorized officials can view your documents. Data is encrypted and privacy-protected.</Tooltip>}>
                          <i className="bi bi-info-circle ms-2" style={{ color: 'var(--at-warning)' }} />
                        </OverlayTrigger>
                      </Form.Label>
                      <Form.Control type="file" name="birthCertificate" accept="application/pdf" onChange={handleFileChange} required />
                      {docFingerprint && (
                        <div className="small mt-2 text-success" style={{ wordBreak: 'break-all' }}>
                          <i className="bi bi-file-earmark-lock me-1"></i>
                          Document fingerprint (SHA-512): {docFingerprint.slice(0, 32)}... This hash is stored encrypted at enrolment and rechecked by the tamper check.
                        </div>
                      )}
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3" controlId="consentCheckbox">
                  <Form.Check
                    type="checkbox"
                    label={<span>I consent to the processing of my data according to the <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--at-info)' }}>Privacy Policy</a>.</span>}
                    checked={consent}
                    onChange={e => setConsent(e.target.checked)}
                    required
                  />
                  {consentError && <div style={{ color: 'var(--at-error-text)' }} className="mt-2">{consentError}</div>}
                </Form.Group>

                <div className="d-flex justify-content-end">
                  <Button
                    variant="primary" className="px-4 py-2"
                    type="submit"
                    size="lg"
                    disabled={isLoading || !consent}
                  >
                    {isLoading ? (
                      <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" style={{ color: 'var(--at-error)' }} />
                    ) : (
                      <i className="bi bi-person-plus-fill me-2"></i>
                    )}
                    Register Athlete
                  </Button>
                </div>
              </Form>

              {showSuccess && (
                <Alert variant="success" className="mt-4">
                  <h5>Success!</h5>
                  <p>Your digital ID (DID) and verifiable credential are being created. You'll receive a QR code for future verification.</p>
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RegistrationForm; 