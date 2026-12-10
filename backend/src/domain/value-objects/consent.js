// Consent value object — represents a real, captured consent record.
// Not fabricated. Must be explicitly granted by a person with authority.

class Consent {
  constructor({ purpose, policyVersion, grantedBy, grantedAt, withdrawnAt }) {
    this.purpose = purpose;           // e.g. 'age-verification', 'biometric-enrolment'
    this.policyVersion = policyVersion; // e.g. '1.0.0'
    this.grantedBy = grantedBy;        // DID or user ID of the consenting party
    this.grantedAt = grantedAt || new Date().toISOString();
    this.withdrawnAt = withdrawnAt || null;
  }

  get isActive() {
    return this.withdrawnAt === null;
  }

  withdraw() {
    this.withdrawnAt = new Date().toISOString();
  }

  toJSON() {
    return {
      purpose: this.purpose,
      policy_version: this.policyVersion,
      granted_by: this.grantedBy,
      granted_at: this.grantedAt,
      withdrawn_at: this.withdrawnAt,
    };
  }
}

// Consent purposes for AgeTrust
const CONSENT_PURPOSES = {
  AGE_VERIFICATION: 'age-verification',
  BIOMETRIC_ENROLMENT: 'biometric-enrolment',
  DOCUMENT_STORAGE: 'document-storage',
  AUDIT_LOGGING: 'audit-logging',
};

// Minimum age for self-consent (Zimbabwe: 18)
const SELF_CONSENT_MIN_AGE = 18;

module.exports = { Consent, CONSENT_PURPOSES, SELF_CONSENT_MIN_AGE };