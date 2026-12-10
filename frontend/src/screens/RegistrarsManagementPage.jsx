import React from 'react';
import { Container, Row, Col, Card, Table, Button, Badge } from 'react-bootstrap';

const RegistrarsManagementPage = () => {
  const [registrars] = useState([
    { id: 1, name: 'J. Dube', school: 'Mbare HS', scope: 'School + season', enrolments: 84, approvalRate: 92, peerMedian: 85, status: 'Normal' },
    { id: 2, name: 'K. Sibanda', school: 'Glen View HS', scope: 'School + season', enrolments: 62, approvalRate: 97, peerMedian: 85, status: 'High' },
    { id: 3, name: 'P. Ncube', school: 'Harare HS', scope: 'School + season', enrolments: 120, approvalRate: 88, peerMedian: 85, status: 'Normal' },
    { id: 4, name: 'R. Mutasa', school: 'Bulawayo Academy', scope: 'School + season', enrolments: 45, approvalRate: 80, peerMedian: 85, status: 'Normal' },
  ]);

  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>Registrar Management</h2>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>{registrars.length} registrars</p>
            </div>
            <Button variant="primary" size="sm">+ Add Registrar</Button>
          </div>

          <Card className="shadow-sm mb-4" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body className="p-0">
              <Table responsive hover className="mb-0">
                <thead>
                  <tr>
                    <th>Registrar</th>
                    <th>School</th>
                    <th>Scope</th>
                    <th>Enrolments</th>
                    <th>Approval Rate</th>
                    <th>Peer Median</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {registrars.map((r) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700 }}>{r.name}</td>
                      <td>{r.school}</td>
                      <td style={{ fontSize: 11 }}>{r.scope}</td>
                      <td>{r.enrolments}</td>
                      <td style={{ fontWeight: 700, color: r.approvalRate > r.peerMedian + 10 ? 'var(--at-warning-text)' : 'var(--at-neutral-900)' }}>{r.approvalRate}%</td>
                      <td>{r.peerMedian}%</td>
                      <td>
                        <span className="badge" style={{
                          background: r.status === 'Normal' ? 'var(--at-success-bg)' : 'var(--at-warning-bg)',
                          color: r.status === 'Normal' ? 'var(--at-success-text)' : 'var(--at-warning-text)',
                        }}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 8, fontSize: 14 }}>Behaviour Signals</h5>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-600)', lineHeight: 1.5, marginBottom: 8 }}>
                K. Sibanda's approval rate is 12 points above peer median. Time-of-day clustering detected (12 enrolments in 2 hours). Flagged for review. No automatic action taken.
              </p>
              <Button variant="ghost" size="sm" style={{ fontSize: 11, padding: '4px 8px' }}>View detailed analytics</Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RegistrarsManagementPage;