# Technical Maturity Re-Audit: AgeTrust Zimbabwe

**Repository:** `age-cheat-zim`
**Audit date:** 6 December 2026
**Baseline:** `MATURITY-AUDIT-2026-12-01.md` (41.4 / 100, Level 2.1)
**Commits since baseline:** 10
**Method:** the same 1-5 ladder and category weights as the baseline, re-scored against freshly executed checks. Evidence is marked VERIFIED (ran it now), READ (source), or ASSUMED (needs production or legal input).

---

## 1. Checks executed today

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Backend lint | `cd backend; npm run lint` | VERIFIED: 0 errors, 4 warnings (baseline: 0 errors) |
| 2 | Domain tests | `cd backend; npm run test:domain` | VERIFIED: **48 passing** (baseline: 40) |
| 3 | Backend dependency audit | `cd backend; npm audit --omit=dev` | VERIFIED: **12 vulns: 2 critical, 6 high, 4 moderate** (baseline: 3 critical, 15 high, 7 moderate) |
| 4 | Root dependency audit | `npm audit --omit=dev` | VERIFIED: 4 high (axios SSRF class) |
| 5 | Contract compile | `cd backend; npx hardhat compile` | VERIFIED: **"Nothing to compile"**: toolchain healthy, artifacts current (baseline: FAILED) |
| 6 | Frontend lint | `cd frontend; npx eslint src/` | VERIFIED: **cannot run**, no eslint config exists in the frontend |
| 7 | Frontend build | `cd frontend; npm run build` | VERIFIED earlier today: passes (Vite 8) |
| 8 | Runtime wiring probe | container with no env loaded | ipfs/credential/blockchain services NULL **without env**; production has them wired (registration end-to-end returned 201 with a VC and encrypted document store) |
| 9 | Private-key persistence | grep `privateKey` in `backend/src` | VERIFIED: **0 matches**: the key is generated but no longer stored |
| 10 | Frontend tests | glob `frontend/src/**/*.test.*` | VERIFIED: 2 boilerplate files only (`App.test.jsx`, `Navbar.test.jsx`) |

Not re-run: coverage (c8), CI status, live uptime. Marked ASSUMED below where it matters.

---

## 2. Score summary

| # | Category | Weight | Raw (1-5) | Score | Baseline | Delta | Rating |
|---|---|---:|---:|---:|---:|---:|---|
| C1 | Architecture & Code Design | 15% | 3.7 | **74** | 67 | +7 | Defined |
| C2 | Test Coverage & Quality | 15% | 3.0 | **60** | 52 | +8 | Defined |
| C3 | Security Engineering | 20% | 2.6 | **52** | 29 | +23 | Repeatable |
| C4 | Data Protection & Privacy | 20% | 2.4 | **48** | 29 | +19 | Repeatable |
| C5 | Reliability & Operability | 10% | 2.4 | **48** | 38 | +10 | Repeatable |
| C6 | Dependency & Build Hygiene | 5% | 2.2 | **44** | 29 | +15 | Repeatable |
| C7 | Delivery Pipeline & DevOps | 10% | 3.0 | **60** | 52 | +8 | Defined |
| C8 | Documentation & Knowledge | 5% | 2.6 | **52** | 36 | +16 | Defined |
| | **Weighted overall** | 100% | | **55.7** | 41.4 | **+14.3** | **2.8 / 5: Repeatable to Defined** |

---

## 3. What moved, and why

### C3 Security: 29 to 52 (+23), the largest gain
Retired since the baseline:
- **S1 (no auth) retired.** JWT + bcrypt(12) login, refresh rotation, lockout after 5 attempts, RBAC on the router, role-gated endpoints, 401/403/423 responses. The role matrix is enforced in the UI and the API.
- **S2 (plaintext athlete keys) retired.** No `privateKey` is persisted anywhere in `backend/src`; the DID is a public identifier and the legacy column stays nullable and unused.
- **S4 (raw documents on IPFS) largely retired.** The selfie never leaves the device (face-api.js in the browser), and documents go to AES-256-GCM encrypted object storage keyed by content hash.
- **S8 (audit not tamper-evident) improved.** `vc_logs` is a hash chain with retry-safe sequence allocation (a real race was found and fixed today).
- Privacy notice rewritten from false absolutes to qualified statements.

Still open, which caps the score:
- `POST /register-athlete` has **no role restriction**: any authenticated user can enrol (READ, `routes.js`).
- **No liveness detection**; the duplicate threshold (10.0) is still uncalibrated.
- 2 critical dependency vulnerabilities remain.
- No MFA, no account provisioning UI, no secret rotation policy.

### C4 Privacy: 29 to 48 (+19)
Gains: data minimisation (embedding, not image), encrypted documents, hashed biometric commitments, consent records carrying policy version and granter, public eligibility endpoint that discloses only verdict, status and age band. Still open: **no DPIA, no DPO, no retention schedule, no erasure workflow that also deletes stored documents** (`EraseAthleteUseCase` does not touch the document store), and cross-border processing (Neon and Vercel in `us-east-1` / global edge) without a documented transfer basis.

### C6 Dependencies and build: 29 to 44 (+15)
Hardhat compiles again; Vite builds; backend audit dropped from 25 to 12 findings. Regression: the frontend lost its eslint configuration, so lint cannot run there at all.

### C8 Documentation: 36 to 52 (+16)
`docs/` now holds the ERD, the design system specification, the deployment runbook, the privacy pillar, PWA architecture notes, an executive summary and two maturity audits. Still absent: ADRs, an OpenAPI contract, a threat model, a DPIA and an incident runbook.

### C2 Testing: 52 to 60 (+8)
48 domain tests (up 8), plus a registration end-to-end API test that now exists. Still zero frontend tests for the screens that carry risk, and the API suite still skips without a database.

### C1, C5, C7: smaller gains
- C1: versioned, checksummed migrations (0001-0007) replaced startup-owned schema; the frontend gained an API client, auth context and design system. The dual-architecture legacy monolith and the entity layering leak remain.
- C5: tiered rate limiting, honest health reporting, a real serverless deployment verified repeatedly. No monitoring, SLO, backup restore or queue for the synchronous registration path.
- C7: deploys are now actually executed, versioned and aliased; CI exists. No staging environment, no dependency or secret scanning in CI (ASSUMED unverified).

---

## 4. Risks still blocking production

| Risk | State |
|---|---|
| Unanchored credentials (no blockchain RPC configured) | Open, now honestly reported by `/api/health` |
| No liveness: a photo of a photo can enrol | Open |
| Uncalibrated duplicate threshold can exclude real children | Open |
| Erasure does not delete stored documents | Open |
| No DPIA / DPO / retention schedule for minors' data | Open |
| Enrolment open to any authenticated role | Open |
| 2 critical dependency vulns | Open |
| No monitoring or tested backup | Open |

---

## 5. Verdict

| Question | Answer |
|---|---|
| Is it a real system? | Yes, and now a deployed one with working auth, RBAC, encrypted storage and a hash-chained audit trail |
| Is it pilot-ready? | Yes, for a closed supervised pilot; disclose the liveness gap in writing |
| Is it production-ready for minors' data? | **Still no.** Blocks: liveness, DPIA/retention, erasure completeness, enrolment role check |
| Would it pass ministry procurement? | Closer: transparency and minimisation improved materially; DPIA and retention still fail the gate |
| **Overall maturity** | **55.7 / 100: Level 2.8 of 5 ("Repeatable to Defined")**, up from 41.4 |

Fastest next returns: close the enrolment role check (hours), delete documents on erasure (a day), liveness + threshold calibration (days), DPIA and retention schedule (the procurement unlock).
