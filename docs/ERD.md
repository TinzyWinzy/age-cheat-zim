# AgeTrust: Entity Relationship Diagram

How the tables relate, as of migration 0007. Solid links are foreign keys.
Dotted links are logical references (by DID or sequence number) with no FK
constraint, kept deliberately so the audit chain never depends on mutable rows.

```mermaid
erDiagram
    roles ||--o{ users : "role_id"
    schools ||--o{ users : "school_id"
    schools ||--o{ athletes : "school_id"
    users ||--o{ refresh_tokens : "user_id (cascade)"
    users ||--o{ revocation_requests : "requested_by / approved_by"
    users ||--o{ adjudication_cases : "decided_by"
    users ||--o{ guardian_athletes : "guardian_id"
    athletes ||--o{ credentials : "athlete_id (cascade)"
    athletes ||--o{ biometric_templates : "athlete_id (cascade)"
    athletes ||--o{ consent_records : "athlete_id (cascade)"
    athletes ||--o{ verification_events : "athlete_id (set null)"
    athletes ||--o{ nft_mints : "athlete_id (set null)"
    athletes ||--o{ guardian_athletes : "athlete_id"
    athletes ||..o{ adjudication_cases : "athlete_did (logical)"
    athletes ||..o{ revocation_requests : "athlete_did (logical)"
    athletes ||..o{ vc_logs : "did (logical)"
    vc_logs ||..o{ audit_anchors : "sequence range (logical)"
```

## Entities

| Table | Holds | Key relations |
| --- | --- | --- |
| `roles` | The eight role names | `users.role_id` |
| `schools` | Registry institutions | `users.school_id`, `athletes.school_id` |
| `users` | Officials, athletes, guardians, admins | `role_id`, `school_id`, `did` (the athlete's credential DID) |
| `refresh_tokens` | Rotating session tokens | `user_id` (cascade) |
| `athletes` | The identity record: name, DOB, school, DID, biometric commitment | `school_id` |
| `credentials` | Issued verifiable credentials (vc hash, policy and tree hashes) | `athlete_id` (cascade) |
| `biometric_templates` | Commitments only, never pixels | `athlete_id` (cascade) |
| `consent_records` | Consent per purpose and policy version | `athlete_id` (cascade) |
| `verification_events` | Every DECIDE() call, replayable | `athlete_id` (set null), `did` |
| `vc_logs` | Tamper-evident hash chain (hashes only, no PII) | Self-referencing by `sequence_num` and `prev_hash` |
| `audit_anchors` | Merkle roots over `vc_logs` ranges, published on chain | Logical range `from_sequence` to `to_sequence` |
| `revocation_requests` | Dual-control revocation: maker and checker | `users.requested_by`, `users.approved_by`, logical `athlete_did` |
| `adjudication_cases` | Contested registrations with a decision and rationale | `users.decided_by`, logical `athlete_did` |
| `guardian_athletes` | Which children belong to which guardian account | `users.guardian_id`, `athletes.athlete_id` |
| `nft_mints` | Soulbound team card mints | `athlete_id` (set null) |
| `schema_migrations` | Applied migration versions and checksums | none |

## Why some links are logical, not foreign

`vc_logs` must survive erasure of the athlete (hashes only, no personal data),
so it cannot hold a cascading FK to `athletes`. `revocation_requests` and
`adjudication_cases` reference the DID string because the athlete row may be
anonymised after erasure while the governance record must remain. The logical
link is enforced by application code and verified by the audit chain.
