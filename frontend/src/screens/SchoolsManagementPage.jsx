import React, { useState } from 'react';
import { Container, Row, Col, Card, Table, Button, Badge, Form } from 'react-bootstrap';

const SchoolsManagementPage = () => {
  const [schools] = useState([
    { id: 1, name: 'Mbare High School', district: 'Harare', athletes: 84, registrars: 2, status: 'Active' },
    { id: 2, name: 'Glen View High School', district: 'Harare', athletes: 62, registrars: 1, status: 'Active' },
    { id: 3, name: 'Harare High School', district: 'Harare', athletes: 120, registrars: 3, status: 'Active' },
    { id: 4, name: 'Bulawayo Academy', district: 'Bulawayo', athletes: 45, registrars: 1, status: 'Pending' },
    { id: 5, name: 'Mutare Boys High', district: 'Manicaland', athletes: 38, registrars: 1, status: 'Active' },
  ]);

  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>Schools Management</h2>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>{schools.length} registered</p>
            </div>
            <Button variant="primary" size="sm">+ Add School</Button>
          </div>

          <Card className="shadow-sm mb-4" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body className="p-0">
              <Table responsive hover className="mb-0">
                <thead>
                  <tr>
                    <th>School</th>
                    <th>District</th>
                    <th>Athletes</th>
                    <th>Registrars</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {schools.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{s.name}</td>
                      <td>{s.district}</td>
                      <td>{s.athletes}</td>
                      <td>{s.registrars}</td>
                      <td>
                        <span className="badge" style={{
                          background: s.status === 'Active' ? 'var(--at-success-bg)' : 'var(--at-warning-bg)',
                          color: s.status === 'Active' ? 'var(--at-success-text)' : 'var(--at-warning-text)',
                        }}>
                          {s.status}
                        </span>
                      </td>
                      <td>
                        <Button variant="ghost" size="sm" style={{ fontSize: 11, padding: '4px 8px' }}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>

          <Card className="shadow-sm" style={{ border: '1px solid var(--at-neutral-200)' }}>
            <Card.Body>
              <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Add New School</h5>
              <Row className="g-2 mb-2">
                <Col md={4}>
                  <Form.Control size="sm" placeholder="School name" />
                </Col>
                <Col md={3}>
                  <Form.Control size="sm" placeholder="District" />
                </Col>
                <Col md={3}>
                  <Form.Control size="sm" placeholder="Registration number" />
                </Col>
                <Col md={2}>
                  <Button variant="primary" size="sm" className="w-100">Register</Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default SchoolsManagementPage;