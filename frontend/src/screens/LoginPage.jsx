import React, { useState } from 'react';
import { Container, Row, Col, Card, Button, Form, Alert } from 'react-bootstrap';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import apiFetch from '../apiClient';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        login(data.user, data.token);
        navigate(from, { replace: true });
      } else {
        setError(data.error?.message || 'Invalid credentials.');
      }
    } catch (err) {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Col md={6} lg={4}>
          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)', borderRadius: 'var(--at-radius-3xl)' }}>
            <Card.Body style={{ padding: '32px 24px' }}>
              <div className="text-center mb-4">
                <div style={{
                  width: 64, height: 64, borderRadius: 6,
                  background: 'var(--at-ink)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 12px', fontSize: 28, fontWeight: 600, color: 'var(--at-paper)',
                  fontFamily: 'var(--at-font-display)',
                  boxShadow: 'var(--at-shadow-md)',
                }} aria-hidden="true">
                  A
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 4 }}>AgeTrust Zimbabwe</h2>
                <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>Sign in to your account</p>
              </div>

              {error && (
                <Alert variant="danger" style={{ background: 'var(--at-error-bg)', color: 'var(--at-error-text)', border: '1px solid var(--at-error-border)', fontSize: 12 }}>
                  {error}
                </Alert>
              )}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="you@agetrust.zw"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ fontSize: 14 }}
                  />
                </Form.Group>
                <Form.Group className="mb-4">
                  <Form.Label style={{ fontSize: 12, fontWeight: 700, color: 'var(--at-neutral-600)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Password</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ fontSize: 14 }}
                  />
                </Form.Group>
                <Button variant="primary" type="submit" className="w-100" disabled={loading} style={{ padding: '12px', fontSize: 14, fontWeight: 800 }}>
                  {loading ? 'Signing in...' : 'Sign in'}
                </Button>
              </Form>

              <div style={{ marginTop: 16, padding: 12, background: 'var(--at-neutral-100)', borderRadius: 8, fontSize: 11, color: 'var(--at-neutral-600)', lineHeight: 1.5 }}>
                <strong>Demo accounts</strong> (password: demo123)<br />
                admin@agetrust.zw · registrar@agetrust.zw · official@agetrust.zw<br />
                adjudicator@agetrust.zw · dha@agetrust.zw · guardian@agetrust.zw · athlete@agetrust.zw · spectator@agetrust.zw
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default LoginPage;