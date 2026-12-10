import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Row, Col, Card, Spinner, Alert, Badge, Button, Modal, Table } from 'react-bootstrap';
import API_URL from '../apiConfig';
import apiFetch from '../apiClient';
import sha256 from 'js-sha256';
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { QRCodeSVG as QRCode } from 'qrcode.react';

const TeamCardPage = () => {
  const { did } = useParams();
  const [athlete, setAthlete] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [verifyStates, setVerifyStates] = useState({});
  const cardRef = useRef();

  useEffect(() => {
    const fetchAthlete = async () => {
      try {
        setLoading(true);
        const response = await apiFetch(`/athlete/${did}`);
        if (!response.ok) throw new Error('Athlete not found');
        const data = await response.json();
        setAthlete(data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAthlete();
  }, [did]);

  const handleShowHistory = async () => {
    setShowHistory(true);
    setHistory([]);
    setHistoryError(null);
    setHistoryLoading(true);
    try {
      const response = await apiFetch(`/logs/${did}`);
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      setHistory(data);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCloseHistory = () => {
    setShowHistory(false);
  };

  const handleVerifyIntegrity = async (log) => {
    if (!log.ipfs_cid) return;
    setVerifyStates((prev) => ({ ...prev, [log.id]: 'loading' }));
    try {
      const ipfsUrl = `https://ipfs.io/ipfs/${log.ipfs_cid}`;
      const response = await fetch(ipfsUrl);
      if (!response.ok) throw new Error('Failed to fetch from IPFS');
      const ipfsLog = await response.json();
      const localLog = { ...log };
      delete localLog.ipfs_cid;
      delete localLog.id;
      const localHash = sha256(JSON.stringify(localLog));
      if (ipfsLog.hash === localHash) {
        setVerifyStates((prev) => ({ ...prev, [log.id]: 'valid' }));
      } else {
        setVerifyStates((prev) => ({ ...prev, [log.id]: 'tampered' }));
      }
    } catch (err) {
      setVerifyStates((prev) => ({ ...prev, [log.id]: 'error' }));
    }
  };

  const handleDownloadPDF = async () => {
    const input = cardRef.current;
    if (!input) return;
    const canvas = await html2canvas(input, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const imgWidth = pageWidth - 40;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 20, 40, imgWidth, imgHeight);
    pdf.save(`${athlete.name || 'team-card'}.pdf`);
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading Team Card...</p>
      </div>
    );
  }

  if (error) {
    return <Alert variant="danger"><strong>Error:</strong> {error}</Alert>;
  }

  if (!athlete) return null;

  // No athlete photo is stored by design. The selfie is reduced to a
  // biometric embedding in the browser and the raw image never reaches
  // the server, so there is no image URL to load here. The previous code
  // built a public IPFS gateway URL from the document metadata hash,
  // which rendered as a broken image on every card. An initials avatar
  // takes that place and the card states the privacy position plainly.
  const initials = String(athlete.name || '?').split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  return (
    <Container className="my-5" style={{ background: 'var(--at-surface-page)' }}>
      <Container className="py-4">
        <Card className="mb-4 shadow-sm border-0">
          <Card.Body>
            <h4 className="mb-2" style={{ color: 'var(--at-brand-primary)' }}>Athlete Team Card</h4>
            <p className="mb-0">
              This page displays the athlete's digital ID, verifiable credential status, and verification history. Officials can scan the QR code or check the DID to instantly verify eligibility and integrity.
            </p>
            <Button variant="outline-primary" className="mt-3" onClick={handleDownloadPDF}>
              <i className="bi bi-download me-2" /> Download Card (PDF)
            </Button>
          </Card.Body>
        </Card>
      </Container>
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <div ref={cardRef}>
            <Card className="shadow-lg" style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)', border: '1px solid var(--at-info-border)' }}>
              <Card.Header as="h3" className="text-center" style={{ background: 'var(--at-info)', color: 'var(--at-neutral-0)' }}>
                Team Card: {athlete.name}
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={5} className="text-center mb-3 mb-md-0">
                    <div className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '110px', height: '110px', background: 'var(--at-info)', color: 'var(--at-neutral-0)', fontSize: '34px', fontWeight: 800 }} aria-label={`Athlete initials ${initials}`}>
                      {initials}
                    </div>
                    <div className="small mt-2 px-2" style={{ color: 'var(--at-neutral-300)' }}>No photo is stored for this athlete. Identity rests on the biometric hash commitment made at enrolment, never on an uploaded image.</div>
                    <div className="mt-3">
                      <OverlayTrigger
                        placement="top"
                        overlay={<Tooltip>Scan this QR code to verify this athlete's DID and credential.</Tooltip>}
                      >
                        <div className="d-inline-block bg-white p-2 rounded">
                          <QRCode value={athlete.did || ''} size={120} />
                        </div>
                      </OverlayTrigger>
                      <div className="text-muted mt-1" style={{ fontSize: '0.9em' }}>
                        <i className="bi bi-qr-code me-1"></i>
                        Scan to verify
                      </div>
                    </div>
                  </Col>
                  <Col md={7}>
                    <h4 style={{ color: 'var(--at-info)' }}>{athlete.name}</h4>
                    <p><strong>DID:</strong> <code style={{ wordBreak: 'break-all' }}>{athlete.did}</code></p>
                    <p><strong>Status:</strong> 
                      <OverlayTrigger
                        placement="right"
                        overlay={<Tooltip>This credential is cryptographically signed and stored on IPFS for tamper-proof verification.</Tooltip>}
                      >
                        <Badge bg={athlete.status === 'Revoked' ? 'danger' : 'success'} className="ms-2">
                          {athlete.status}
                        </Badge>
                      </OverlayTrigger>
                    </p>
                    <p><strong>Sport:</strong> {athlete.sport}</p>
                    <p><strong>School ID:</strong> {athlete.school_id}</p>
                    <p><strong>Registered:</strong> {athlete.registered_at ? new Date(athlete.registered_at).toLocaleString() : 'N/A'}</p>
                    <p><strong>NFT Token ID:</strong> {athlete.nft_token_id || <span className="text-muted">N/A</span>}</p>
                    <p><strong>NFT Metadata URI:</strong> {athlete.nft_metadata_uri ? (
                      athlete.nft_metadata_uri.startsWith('ipfs://') ? (
                        <a style={{ color: 'var(--at-info)' }} href={athlete.nft_metadata_uri.replace('ipfs://', 'https://ipfs.io/ipfs/')} target="_blank" rel="noopener noreferrer">View on IPFS</a>
                      ) : (
                        <code style={{ wordBreak: 'break-all' }}>{athlete.nft_metadata_uri}</code>
                      )
                    ) : <span className="text-muted">N/A</span>}</p>
                    <Button variant="info" className="mt-3 me-2" onClick={handleShowHistory}>View History</Button>
                    <Button variant="secondary" href="/dashboard" className="mt-3">Back to Dashboard</Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </div>
        </Col>
      </Row>
      <Modal show={showHistory} onHide={handleCloseHistory} size="lg" centered>
        <Modal.Header closeButton style={{ background: 'var(--at-info)', color: 'var(--at-neutral-0)' }}>
          <Modal.Title>Verification & Audit History</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ background: 'var(--at-neutral-800)', color: 'var(--at-neutral-0)' }}>
          {historyLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2" style={{ color: 'var(--at-info)' }}>Loading history...</p>
            </div>
          ) : historyError ? (
            <Alert variant="danger" style={{ background: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: '1px solid var(--at-error-border)' }}>{historyError}</Alert>
          ) : history.length === 0 ? (
            <Alert variant="info" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', border: '1px solid var(--at-warning-border)' }}>No history found for this athlete.</Alert>
          ) : (
            <Table responsive striped hover style={{ border: '1px solid var(--at-info-border)' }}>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Reason</th>
                  <th>Integrity</th>
                </tr>
              </thead>
              <tbody>
                {history.map((log) => (
                  <tr key={log.id}>
                    <td>{log.action}</td>
                    <td>{new Date(log.timestamp).toLocaleString()}</td>
                    <td>{log.actor_id || log.actor || <span className="text-muted">N/A</span>}</td>
                    <td>{log.reason || <span className="text-muted">N/A</span>}</td>
                    <td>
                      {log.ipfs_cid ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline-info"
                            onClick={() => handleVerifyIntegrity(log)}
                            disabled={verifyStates[log.id] === 'loading'}
                          >
                            Verify Integrity
                          </Button>
                          {verifyStates[log.id] === 'loading' && <span className="ms-2" style={{ color: 'var(--at-warning-text)' }}>Checking...</span>}
                          {verifyStates[log.id] === 'valid' && <span className="ms-2 badge" style={{ background: 'var(--at-success-bg)', color: 'var(--at-success-text)' }}>Valid</span>}
                          {verifyStates[log.id] === 'tampered' && <span className="ms-2 badge" style={{ background: 'var(--at-error-bg)', color: 'var(--at-error-text)' }}>Tampered</span>}
                          {verifyStates[log.id] === 'error' && <span className="ms-2 badge" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)' }}>Error</span>}
                        </>
                      ) : (
                        <span className="badge" style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)' }}>Not Available</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer style={{ background: 'var(--at-neutral-800)' }}>
          <Button variant="secondary" onClick={handleCloseHistory}>Close</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default TeamCardPage; 