import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center">
        <Col md={10} lg={8}>
          {/* Hero */}
          <div className="text-center mb-5" style={{ padding: '40px 0' }}>
            <div
              style={{
                width: 72, height: 72, borderRadius: 6,
                background: 'var(--at-ink)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px', fontSize: 32, fontWeight: 600, color: 'var(--at-paper)',
                fontFamily: 'var(--at-font-display)',
                boxShadow: 'var(--at-shadow-md)',
              }}
              aria-hidden="true"
            >
              A
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--at-brand-primary)', letterSpacing: '-0.5px', marginBottom: 8 }}>
              AgeTrust Zimbabwe
            </h1>
            <p style={{ fontSize: 14, color: 'var(--at-neutral-500)', maxWidth: 400, margin: '0 auto', lineHeight: 1.5 }}>
              Tamper-proof digital identity for fair youth sports. Powered by blockchain, biometrics, and government trust.
            </p>
          </div>

          {/* Quick Actions */}
          <Row className="g-3 mb-4">
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body className="d-flex flex-column">
                  <div style={{ fontSize: 32, marginBottom: 8 }} aria-hidden="true">&#128269;</div>
                  <h5 style={{ fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>Verify Athlete</h5>
                  <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', flex: 1, lineHeight: 1.5 }}>
                    Instantly verify an athlete's age and eligibility using their Digital ID.
                  </p>
                  <Link to="/verify" className="btn btn-primary mt-2" style={{ alignSelf: 'flex-start' }}>
                    Verify now
                  </Link>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body className="d-flex flex-column">
                  <div style={{ fontSize: 32, marginBottom: 8 }} aria-hidden="true">&#128100;</div>
                  <h5 style={{ fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>Register Athlete</h5>
                  <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', flex: 1, lineHeight: 1.5 }}>
                    Create a secure digital identity with biometric verification and blockchain credential.
                  </p>
                  <Link to="/register" className="btn btn-primary mt-2" style={{ alignSelf: 'flex-start' }}>
                    Register now
                  </Link>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Monitoring Section */}
          <Card className="shadow-sm mb-4" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 12 }}>Monitoring</h5>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/dashboard" className="btn btn-outline-primary btn-sm">Dashboard</Link>
                <Link to="/logs" className="btn btn-outline-primary btn-sm">Blockchain Logs</Link>
                <Link to="/fraud-alerts" className="btn btn-outline-primary btn-sm">Fraud Alerts</Link>
              </div>
            </Card.Body>
          </Card>

          {/* Help */}
          <div className="text-center" style={{ padding: '20px 0' }}>
            <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', marginBottom: 8 }}>
              Need help? Check our FAQ or contact support.
            </p>
            <Link to="/privacy" style={{ color: 'var(--at-info)', fontSize: 12, fontWeight: 600 }}>
              Privacy Policy
            </Link>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default HomePage;