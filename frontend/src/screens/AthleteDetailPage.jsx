import React from 'react';
import { Container, Row, Col, Card, Button, Badge } from 'react-bootstrap';
import { useParams } from 'react-router-dom';

const AthleteDetailPage = () => {
  const { did } = useParams();

  const athlete = {
    name: 'Tendai Moyo',
    did: did || 'did:ethr:0x4a...9f2c',
    dob: '14 Mar 2011',
    ageBand: 'U-15',
    gender: 'Male',
    sport: 'Football',
    school: 'Mbare HS',
    schoolId: 'MBR-042',
    status: 'Valid',
    guardian: 'R. Moyo',
    guardianId: '63-2345678-A-42',
    relationship: 'Father',
    guardianVerified: true,
    consentVersion: 'v2.1',
    token: '#1842',
    assuranceLevel: 'A (registry verified)',
    issuedAt: '12 Jan 2026',
    issuedBy: 'J. Dube',
    counterSignedBy: 'P. Ncube',
    policyVersion: 'v2.3',
    totalVerifications: 14,
    lastVerified: 'Today, 14:32',
    lastResult: 'Eligible',
    revoked: false,
    appeals: 'None',
  };

  return (
    <Container fluid className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row>
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--at-brand-primary)', marginBottom: 2 }}>
                Athlete Detail &middot; {athlete.name}
              </h2>
              <p style={{ fontSize: 12, color: 'var(--at-neutral-500)', margin: 0 }}>
                DID: {athlete.did} &middot; {athlete.school} &middot; Token {athlete.token}
              </p>
            </div>
            <div className="d-flex gap-2">
              <Button variant="danger" size="sm">Revoke Credential</Button>
            </div>
          </div>

          <Row className="g-3">
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Identity</h5>
                  {[
                    ['Name', athlete.name],
                    ['Date of birth', athlete.dob],
                    ['Age band', athlete.ageBand],
                    ['Gender', athlete.gender],
                    ['Sport', athlete.sport],
                    ['School', athlete.school],
                    ['School ID', athlete.schoolId],
                    ['Status', athlete.status],
                  ].map(([k, v]) => (
                    <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                      <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                      <span style={{ fontWeight: 700, color: k === 'Status' ? 'var(--at-success-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Guardian Binding</h5>
                  {[
                    ['Guardian', athlete.guardian],
                    ['Guardian ID', athlete.guardianId],
                    ['Relationship', athlete.relationship],
                    ['Verified', athlete.guardianVerified ? 'Yes' : 'No'],
                    ['Consent version', athlete.consentVersion],
                  ].map(([k, v]) => (
                    <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                      <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                      <span style={{ fontWeight: 700, color: k === 'Verified' ? 'var(--at-success-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Credential</h5>
                  {[
                    ['DID', athlete.did],
                    ['NFT token', athlete.token],
                    ['Assurance level', athlete.assuranceLevel],
                    ['Issued at', athlete.issuedAt],
                    ['Issued by', athlete.issuedBy],
                    ['Counter-signed by', athlete.counterSignedBy],
                    ['Policy version', athlete.policyVersion],
                  ].map(([k, v]) => (
                    <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                      <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                      <span style={{ fontWeight: 700, fontSize: k === 'DID' ? 10 : 13, fontFamily: k === 'DID' ? 'var(--at-font-mono)' : 'inherit' }}>{v}</span>
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="shadow-sm h-100" style={{ border: '1px solid var(--at-neutral-200)' }}>
                <Card.Body>
                  <h5 style={{ fontWeight: 700, color: 'var(--at-brand-primary)', marginBottom: 12, fontSize: 14 }}>Verification History</h5>
                  {[
                    ['Total verifications', athlete.totalVerifications],
                    ['Last verified', athlete.lastVerified],
                    ['Last result', athlete.lastResult],
                    ['Revocation status', athlete.revoked ? 'Revoked' : 'Not revoked'],
                    ['Appeals', athlete.appeals],
                  ].map(([k, v]) => (
                    <div key={k} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--at-neutral-100)', fontSize: 13 }}>
                      <span style={{ color: 'var(--at-neutral-500)', fontWeight: 600 }}>{k}</span>
                      <span style={{ fontWeight: 700, color: k === 'Last result' ? 'var(--at-success-text)' : k === 'Revocation status' ? 'var(--at-success-text)' : 'var(--at-neutral-900)' }}>{v}</span>
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>
    </Container>
  );
};

export default AthleteDetailPage;