import React from 'react';
import { Container, Row, Col, Card, Button, Badge } from 'react-bootstrap';

const AdjudicatorNotificationPage = () => {
  const notifications = [
    { id: 1, type: 'info', title: 'New case assigned', message: 'Case DC-2026-0092 has been assigned to Panel #2 for review.', date: '05 Dec 2026', read: false },
    { id: 2, type: 'warning', title: 'Case auto-escalating', message: 'Case DC-2026-0088 will auto-escalate in 2 days if not decided.', date: '04 Dec 2026', read: false },
    { id: 3, type: 'success', title: 'Appeal submitted', message: 'Athlete T. Moyo has submitted an appeal for case DC-2026-0079.', date: '03 Dec 2026', read: true },
    { id: 4, type: 'info', title: 'Policy updated', message: 'Policy version updated to v2.3. Risk threshold raised to 55.', date: '01 Dec 2026', read: true },
  ];

  const getTypeStyle = (type) => {
    switch (type) {
      case 'success': return { bg: 'var(--at-success-bg)', color: 'var(--at-success-text)', icon: '&#10003;' };
      case 'warning': return { bg: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', icon: '&#9888;' };
      case 'error': return { bg: 'var(--at-error-bg)', color: 'var(--at-error-text)', icon: '&#10007;' };
      default: return { bg: 'var(--at-info-bg)', color: 'var(--at-info-text)', icon: '&#8505;' };
    }
  };

  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>Panel Notifications</h2>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>Adjudication panel updates</p>
            </div>
            <Button variant="ghost" size="sm" style={{ background: 'var(--at-neutral-100)', color: 'var(--at-neutral-700)', fontSize: 11 }}>Mark all read</Button>
          </div>

          {notifications.map((n) => {
            const style = getTypeStyle(n.type);
            return (
              <Card key={n.id} className="shadow-sm mb-2" style={{ border: `1px solid ${n.read ? 'var(--at-neutral-200)' : 'var(--at-info-border)'}`, background: n.read ? 'var(--at-neutral-0)' : 'var(--at-info-bg)' }}>
                <Card.Body style={{ padding: '12px 14px' }}>
                  <div className="d-flex gap-3">
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: style.bg, color: style.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: style.icon }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--at-neutral-600)', lineHeight: 1.4, marginBottom: 4 }}>{n.message}</div>
                      <div style={{ fontSize: 10, color: 'var(--at-neutral-400)' }}>{n.date}</div>
                    </div>
                    {!n.read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--at-info)', flexShrink: 0, marginTop: 4 }} />}
                  </div>
                </Card.Body>
              </Card>
            );
          })}

          {notifications.length === 0 && (
            <Card className="shadow-sm text-center" style={{ padding: '48px 24px', border: '1px solid var(--at-neutral-200)' }}>
              <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.6 }} aria-hidden="true">&#128276;</div>
              <h5 style={{ fontWeight: 800, color: 'var(--at-neutral-900)', marginBottom: 6 }}>No notifications</h5>
              <p style={{ fontSize: 13, color: 'var(--at-neutral-500)', marginBottom: 0, lineHeight: 1.5 }}>Panel notifications will appear here when cases are assigned or updated.</p>
            </Card>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default AdjudicatorNotificationPage;