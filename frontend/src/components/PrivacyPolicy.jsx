import React from 'react';
import { Container, Card } from 'react-bootstrap';

const PrivacyPolicy = () => (
  <Container className="py-4" style={{ background: 'var(--at-surface-page)' }}>
    <Card className="shadow-sm border-0">
      <Card.Body>
        <h2 className="mb-3" style={{ color: 'var(--at-brand-primary)' }}>Privacy Policy</h2>
        <p>
          <strong>Data Security:</strong> Access to athlete records is restricted to authenticated officials. Data is transmitted over HTTPS. Data at rest is protected by database-level access controls.
        </p>
        <p>
          <strong>Biometric Privacy:</strong> Your selfie is processed to extract a mathematical face embedding. The embedding vector is stored and used for duplicate detection. The original image may be retained for audit purposes.
        </p>
        <p>
          <strong>Document Storage:</strong> Uploaded birth certificates and other documents are stored and referenced by a content hash. Access is restricted to authorised personnel for verification purposes.
        </p>
        <p>
          <strong>Audit Logging:</strong> Registration, verification, and revocation actions are logged with timestamps and actor identifiers. Logs are hash-pinned for integrity verification.
        </p>
        <p>
          <strong>Consent:</strong> By using AgeTrust Zimbabwe, you consent to the secure processing of your data for the purpose of age and identity verification in youth sports.
        </p>
      </Card.Body>
    </Card>
  </Container>
);

export default PrivacyPolicy; 