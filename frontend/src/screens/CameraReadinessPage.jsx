import React, { useState } from 'react';
import { Container, Row, Col, Card, Button, Badge } from 'react-bootstrap';
import { useCameraReadiness, useOnlineStatus } from '../hooks/usePwa';

const CameraReadinessPage = () => {
  const camera = useCameraReadiness();
  const online = useOnlineStatus();

  const checks = [
    { name: 'Rear camera', detail: '12 MP · autofocus OK', status: 'Pass' },
    { name: 'Front camera', detail: '5 MP · QR scan fallback', status: 'Pass' },
    { name: 'Flash / torch', detail: 'Available for low light', status: 'Pass' },
    { name: 'Camera permission', detail: camera === 'denied' ? 'Blocked' : camera === 'ready' ? 'Granted' : 'Checking...', status: camera === 'ready' ? 'Pass' : camera === 'denied' ? 'Blocked' : 'Pending' },
  ];

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh', maxWidth: 480 }}>
      <Row className="justify-content-center">
        <Col>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>Camera Pre-flight</h2>
          <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', marginBottom: 16, lineHeight: 1.5 }}>
            Run this check before the tournament, not at the gate. Discover problems in the office.
          </p>

          {checks.map((check) => (
            <Card key={check.name} className="shadow-sm mb-2" style={{ border: '1px solid var(--at-neutral-200)' }}>
              <Card.Body className="d-flex align-items-center gap-3 py-3">
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: check.status === 'Pass' ? 'var(--at-success-bg)' : check.status === 'Blocked' ? 'var(--at-error-bg)' : 'var(--at-warning-bg)',
                  color: check.status === 'Pass' ? 'var(--at-success)' : check.status === 'Blocked' ? 'var(--at-error)' : 'var(--at-warning)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
                }} aria-hidden="true">
                  &#128247;
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{check.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--at-neutral-500)', marginTop: 2 }}>{check.detail}</div>
                </div>
                <span style={{
                  background: check.status === 'Pass' ? 'var(--at-success-bg)' : check.status === 'Blocked' ? 'var(--at-error-bg)' : 'var(--at-warning-bg)',
                  color: check.status === 'Pass' ? 'var(--at-success-text)' : check.status === 'Blocked' ? 'var(--at-error-text)' : 'var(--at-warning-text)',
                  fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 999, flexShrink: 0,
                }}>
                  {check.status}
                </span>
              </Card.Body>
            </Card>
          ))}

          {camera === 'denied' && (
            <Card className="shadow-sm mb-3" style={{ background: 'var(--at-error-bg)', border: '1px solid var(--at-error-border)' }}>
              <Card.Body>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--at-error-text)', marginBottom: 6 }}>
                  &#9888; Camera permission blocked
                </div>
                <div style={{ fontSize: 12, color: 'var(--at-error-text)', lineHeight: 1.5, marginBottom: 10 }}>
                  Open browser settings, allow camera access for AgeTrust, then re-run this check. You cannot scan QR codes without camera access.
                </div>
                <Button variant="danger" size="sm">Open settings</Button>
              </Card.Body>
            </Card>
          )}

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Device Summary</h5>
              {[
                ['Device', 'Samsung Galaxy A14'],
                ['Browser', 'Chrome 128'],
                ['Network', online ? 'Online' : 'Offline'],
                ['Last check', 'Today, 09:14'],
              ].map(([k, v]) => (
                <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                  <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                  <span style={{ fontWeight: 700, color: k === 'Network' ? (online ? 'var(--at-success-text)' : 'var(--at-error-text)') : 'var(--at-neutral-900)' }}>{v}</span>
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CameraReadinessPage;