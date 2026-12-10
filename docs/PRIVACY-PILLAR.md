# AgeTrust Zimbabwe — Privacy Pillar

## Purpose

This document defines the privacy framework for AgeTrust Zimbabwe. It is a first-class architectural pillar, not an afterthought. Every design decision, data flow, and storage mechanism must conform to this framework.

The system processes children's biometric and identity data. The children are 10–18 years old. The data includes facial embeddings, birth certificates, names, dates of birth, schools, and sports. This is special-category data under Zimbabwe's Data Protection Act [Chapter 10:27] and equivalent to POPIA special personal information.

## Core Principles

### 1. Data Minimisation
Store only what is necessary for the stated purpose. No surplus PII. No raw biometric images. No private keys. No unencrypted documents.

### 2. Purpose Limitation
Data is collected for age verification in youth sport only. No secondary use without explicit consent. No profiling, no analytics on individual children.

### 3. Encryption at Rest
All sensitive data is encrypted with AES-256-GCM before storage. Keys are derived from a master secret using HKDF-SHA256. Purpose-specific keys ensure compromise of one key does not compromise others.

### 4. No Public Storage
No data is published to public IPFS, public blockchains, or any unauthenticated store. Documents are stored in an encrypted, content-addressed local store. Only cryptographic commitments (hashes) are stored on-chain.

### 5. Biometric Commitments, Not Raw Embeddings
Face embeddings are converted to one-way cryptographic commitments (HMAC-SHA256) before storage. The original embedding cannot be recovered. Duplicate detection works by comparing commitments.

### 6. Tamper-Evident Audit Trail
Every log entry is hash-chained to the previous entry. Altering any entry breaks the chain and is detectable. The chain is verified on startup and on demand.

### 7. Consent is Captured, Not Fabricated
Consent is explicitly granted by a person with authority (parent/guardian for minors under 18, or the individual if 18+). Consent records include purpose, policy version, grantor, and timestamp. Withdrawal is supported.

### 8. Right to Erasure
Every athlete can request deletion of all their data. Erasure removes: biometric commitments, document ciphertext, athlete record, and replaces the DID in logs with a tombstone. On-chain NFTs are marked revoked (cannot be deleted, but are invalidated).

### 9. No Cross-Border Transfer
Data is processed and stored in the jurisdiction where it is collected. No third-party cloud storage for sensitive data. Encryption keys are managed locally.

### 10. Zero External Privacy Dependencies
All privacy primitives use Node.js built-in crypto. No third-party encryption libraries, no external key management services, no cloud storage providers for sensitive data. This maximises auditability and minimises supply-chain risk.

## Privacy Architecture

### Encryption Service (`encryption-service.js`)
- AES-256-GCM authenticated encryption
- HKDF-SHA256 key derivation from master secret
- Purpose-specific keys: `biometric-commitment`, `document`, `audit`, `default`
- Content hashing (SHA-256) for content-addressed storage
- Secure random token generation
- HMAC for integrity checks

### Biometric Commitment Service (`biometric-commitment-service.js`)
- Converts face embeddings to HMAC-SHA256 commitments
- One-way: original embedding cannot be recovered
- Constant-time comparison (prevents timing attacks)
- Duplicate detection by comparing commitments

### Secure Document Store (`secure-document-store.js`)
- Replaces public IPFS with encrypted, content-addressed local storage
- Documents encrypted before write, decrypted on read
- Secure erase: overwrite with random data before deletion
- No external dependencies, no network calls

### Chained Audit Log (`chained-log-repository.js`)
- Hash-chained entries (SHA-256)
- Genesis hash for the first entry
- Verification function detects tampering
- Sequence numbers prevent gaps or reordering

### Consent Value Object (`consent.js`)
- Real consent records with purpose, policy version, grantor, timestamp
- Active/withdrawn state
- Minimum age for self-consent (18 in Zimbabwe)
- Parental/guardian consent required for minors

### Erasure Use Case (`erase-athlete.js`)
- Deletes biometric commitments, document ciphertext, athlete record
- Replaces DID in logs with tombstone (no PII)
- Marks on-chain NFT as revoked
- Logs the erasure as a hash-only tombstone

## Data Flow (Registration)

```
1. Official submits: name, DOB, gender, sport, school, selfie, birth certificate
2. Selfie → DeepFace → embedding vector (in memory only, never stored raw)
3. Embedding → BiometricCommitmentService.commit() → HMAC commitment (stored)
4. Embedding compared against existing commitments → duplicate check
5. Birth certificate → SecureDocumentStore.store() → encrypted, content-addressed
6. Selfie → SecureDocumentStore.store() → encrypted, content-addressed
7. DID generated (random wallet, private key discarded)
8. VC issued (signed by issuer key)
9. Athlete record saved (name, DOB, DID, commitment, document hashes — NO raw images, NO private key)
10. Audit log entry (hash-chained)
11. Consent record (captured, not fabricated)
12. NFT minted (DID + commitment hash on-chain, not raw biometric)
```

## Data Flow (Verification)

```
1. Organiser queries DID
2. System looks up athlete by DID
3. Returns: name, age, eligibility, status, credential validity
4. Logs verification event (hash-chained, no PII in log)
5. PWA caches result for offline access (NetworkFirst, 24h expiry)
```

## Data Flow (Erasure)

```
1. Request received (from athlete or guardian)
2. Athlete record found by DID
3. Biometric commitment set to null
4. Document ciphertexts erased (secure overwrite + delete)
5. Athlete name replaced with [ERASED], DOB set to null
6. On-chain NFT marked revoked (cannot delete, but invalidated)
7. Tombstone logged (hash-only, no PII, no DID)
8. Consent records marked withdrawn
```

## What is Stored vs. What is Not

| Data | Stored? | Where | Format |
|---|---|---|---|
| Athlete name | Yes (until erasure) | PostgreSQL | Plaintext (encrypted at DB level) |
| Date of birth | Yes (until erasure) | PostgreSQL | Plaintext (encrypted at DB level) |
| Gender | Yes | PostgreSQL | Plaintext |
| School ID | Yes | PostgreSQL | Foreign key |
| Sport | Yes | PostgreSQL | Plaintext |
| DID | Yes | PostgreSQL | Text |
| Biometric commitment | Yes | PostgreSQL | HMAC hex string |
| Raw face image | NO | — | Never stored |
| Face embedding | NO | — | In memory only, then discarded |
| Birth certificate (raw) | NO | — | Never stored |
| Birth certificate (encrypted) | Yes | SecureDocumentStore | AES-256-GCM ciphertext |
| Athlete private key | NO | — | Discarded after DID generation |
| VC JWT | Yes | PostgreSQL | Signed JWT |
| NFT token ID | Yes | PostgreSQL | Text |
| Audit log entries | Yes | PostgreSQL | Hash-chained, no PII |
| Consent records | Yes | PostgreSQL | Structured records |

## DPIA (Data Protection Impact Assessment)

### Processing Activities
1. Registration of youth athletes (10–18 years)
2. Biometric enrolment (face embedding → commitment)
3. Document storage (birth certificates, encrypted)
4. Age verification by officials
5. Credential revocation
6. Audit logging

### Risk Assessment
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Unauthorised access to athlete data | Medium | High | API key auth, role separation, encryption at rest |
| Biometric data breach | Low | Catastrophic | Commitments only, no raw embeddings stored |
| Document leak (birth certificates) | Low | High | AES-256-GCM encryption, content-addressed storage |
| Consent fabrication | Eliminated | — | Real consent capture with parental approval |
| Inability to erase | Eliminated | — | Erasure use case implemented |
| Cross-border data transfer | Eliminated | — | Local storage only, no third-party cloud |
| Supply chain compromise | Low | Medium | Zero external privacy dependencies |

### Lawful Basis
- Consent (with parental/guardian approval for minors)
- Legitimate interest (fraud prevention in youth sport)
- Legal obligation (sports federation regulations)

### Data Retention
- Active athletes: retained while registered
- Erased athletes: all data deleted within 30 days of request
- Audit logs: retained for 7 years (regulatory requirement), PII replaced with tombstones
- On-chain NFTs: cannot be deleted, marked revoked

## Post-Quantum Readiness

### What is Already Post-Quantum Safe

| Primitive | Algorithm | Quantum Security | Notes |
|---|---|---|---|
| Symmetric encryption | AES-256-GCM | 128-bit (Grover's) | Sufficient. Grover's halves key space but 128-bit remains secure. |
| Key derivation | HKDF-SHA512 | 256-bit preimage | SHA-512 provides 256-bit quantum security for preimage resistance. |
| Content hashing | SHA-512 | 256-bit preimage | Upgraded from SHA-256 for doubled quantum margin. |
| Message authentication | HMAC-SHA512 | 256-bit | Upgraded from SHA-256. |
| Biometric commitments | HMAC-SHA512 | 256-bit | One-way, quantum-resistant. |
| Internal signatures | WOTS+ (hash-based) | 256-bit | Post-quantum secure. Hash-based, no lattice or number-theoretic assumptions. |

### What is NOT Yet Post-Quantum Safe

| Component | Algorithm | Vulnerability | Migration Path |
|---|---|---|---|
| DID generation | ECDSA (secp256k1) | Shor's algorithm | Migrate to ML-DSA (Dilithium) when Node.js/OpenSSL supports it natively |
| VC signing | ES256K (ECDSA) | Shor's algorithm | Migrate to ML-DSA or SLH-DSA (SPHINCS+) |
| Blockchain (Ethereum/Polygon) | ECDSA | Shor's algorithm | Requires PQ-safe L1 or L2. Monitor Ethereum's PQ roadmap. |
| Key exchange (if any) | ECDH | Shor's algorithm | Migrate to ML-KEM (Kyber) |

### Mitigation Strategy

1. **Immediate**: All symmetric primitives upgraded to SHA-512 (done). WOTS+ added for internal attestations (done).
2. **Short-term**: Hybrid signatures — keep ECDSA for compatibility, add WOTS+ as a second layer. Verify both.
3. **Medium-term**: Migrate DID/VC to ML-DSA when Node.js crypto or OpenSSL 3.x provides native support.
4. **Long-term**: Migrate to a PQ-safe blockchain or L2 when available.

### WOTS+ Implementation

WOTS+ (Winternitz One-Time Signature Plus) is implemented in `post-quantum-signature.js`. It is:
- Hash-based (only requires SHA-512)
- Post-quantum secure (no number-theoretic assumptions)
- Stateless (no key state to manage)
- Self-contained (zero external dependencies)
- AgeTrust's own IP

Limitations:
- One-time use per key pair (each key signs one message)
- Large signature size (~8KB per signature)
- Key generation is relatively slow

Suitable for: audit log entry signing, consent record attestation, erasure certificates.

### Quantum Threat Timeline

Current consensus (2026): Cryptographically relevant quantum computers (CRQCs) capable of breaking ECDSA are estimated to be 10-20 years away. However:
- "Harvest now, decrypt later" attacks mean data encrypted today with classical crypto may be compromised in the future
- Biometric data (children's faces) has a lifetime of decades — a quantum computer in 2040 could retroactively compromise today's encryption
- This is why symmetric crypto (AES-256) is already sufficient, but asymmetric crypto (ECDSA) is the real risk

### Action Items

- [x] Upgrade hash functions to SHA-512 (doubles quantum margin)
- [x] Implement WOTS+ for post-quantum signatures
- [x] Document quantum-readiness status
- [ ] Implement hybrid ECDSA + WOTS+ signatures for VCs
- [ ] Monitor Node.js/OpenSSL for native ML-DSA/ML-KEM support
- [ ] Plan migration to PQ-safe DID method (did:pq or similar)
- [ ] Monitor Ethereum PQ roadmap for blockchain migration

## Compliance Checklist

- [x] Data minimisation: only necessary data stored
- [x] No raw biometrics stored (commitments only)
- [x] No private keys stored
- [x] Encryption at rest (AES-256-GCM)
- [x] No public IPFS for sensitive data
- [x] Tamper-evident audit trail (hash-chained)
- [x] Real consent capture (not fabricated)
- [x] Right to erasure implemented
- [x] No cross-border transfer
- [x] Zero external privacy dependencies
- [x] API authentication and authorisation
- [x] Server-derived actor IDs (no spoofing)
- [ ] Parental consent workflow (UI needed)
- [ ] DPIA reviewed by legal counsel
- [ ] DPO appointed
- [ ] Retention schedule enforced (automated cleanup)
- [ ] Encryption key rotation procedure
- [ ] Penetration testing
- [ ] Third-party security audit