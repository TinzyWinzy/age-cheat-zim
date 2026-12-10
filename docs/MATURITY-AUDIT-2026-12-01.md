# Technical Maturity Audit — AgeTrust Zimbabwe

**Repository:** `age-cheat-zim`
**Audit date:** 1 December 2026
**Commits reviewed:** 32 (`f8ab35f` HEAD)
**Auditor method:** static review of all tracked source, plus executed checks (lint, unit tests, coverage, dependency audit, contract build, frontend build, runtime wiring probe). Every score below cites evidence and a reproduction command.

---

## 1. Method & Evidence Legend

| Marker | Meaning |
|---|---|
| ✅ **VERIFIED** | I ran it / read it directly in this audit and the result is quoted |
| 📄 **READ** | Established by reading source, not by execution |
| ⚠️ **ASSUMED** | Cannot be verified here (needs cloud credentials, production data, or legal input) — treated as unproven |

**Checks executed:**

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Backend lint | `cd backend; npm run lint` | ✅ Pass — 0 errors (exit 0) |
| 2 | Domain unit tests | `cd backend; npm run test:domain` | ✅ Pass — **40 passing**, 0 failing |
| 3 | Domain coverage | `npx c8 npm run test:domain` | ✅ Statements 96.4%, Branches 97.1%, Functions 89.7% |
| 4 | Production dependency audit | `cd backend; npm audit --omit=dev` | ✅ **3 critical, 15 high, 7 moderate** |
| 5 | Smart contract build | `cd backend; npx hardhat compile` | ✅ **FAILS** — `Cannot find module './_baseUniq'` |
| 6 | Frontend lint | `cd frontend; npx eslint src/` | ✅ Pass — 0 errors, 4 warnings |
| 7 | Frontend build (non-CI) | `react-scripts build` | ✅ Pass — 386 kB gzip total |
| 8 | Frontend build (as CI runs it) | `CI=true react-scripts build` | ✅ **FAILS** — warnings promoted to errors (`Failed to compile`) |
| 9 | Runtime dependency wiring | `node -e "require(container)…"` | ✅ **3 of 7 optional services resolve to `NULL`** |

---

## 2. Scorecard

### 2.1 Scoring rubric

Each criterion is scored 1–5 against a fixed ladder, then weighted into a category score (0–100). Weights reflect what matters for a system that holds **children's biometric and identity data** and will be presented to **sports federations, schools and government**.

**Criterion ladder:**
- **1 – Initial**: ad hoc, undocumented, or the control is absent
- **2 – Repeatable**: exists but inconsistent, manual, or unenforced
- **3 – Defined**: standardised and documented, partially automated
- **4 – Managed**: automated and measured, evidence retained
- **5 – Optimised**: continuously verified, independently assessed

**Category score** = Σ (criterion ÷ 5 × weight) × 100, weights summing to 100%.

---

### 2.2 Score summary

| # | Category | Weight | Raw (1–5) | Score /100 | Rating |
|---|---|---:|---:|---:|---|
| C1 | Architecture & Code Design | 15% | 3.4 | **67** | Defined |
| C2 | Test Coverage & Quality | 15% | 2.6 | **52** | Repeatable |
| C3 | Security Engineering | 20% | 1.4 | **29** | Initial |
| C4 | Data Protection & Privacy Compliance | 20% | 1.4 | **29** | Initial |
| C5 | Reliability & Operability | 10% | 1.9 | **38** | Initial |
| C6 | Dependency & Build Hygiene | 5% | 1.4 | **29** | Initial |
| C7 | Delivery Pipeline & DevOps | 10% | 2.6 | **52** | Repeatable |
| C8 | Documentation & Knowledge Transfer | 5% | 1.8 | **36** | Initial |
| | **Weighted overall maturity** | **100%** | | **41.4** | **2.1 / 5 — "Initial→Repeatable"** |

**Headline:** the engineering *craft* (domain modelling, error handling, clean architecture) is **ahead** of the engineering *controls* (security, privacy, availability). The product is a credible technical **prototype**; it is not yet a **production** platform. Weighted maturity **41.4 / 100**, i.e. mid-way between "Initial" and "Repeatable".

---

## 3. Category Detail

### C1 — Architecture & Code Design — 67/100 (raw 3.4, weight 15%)

**What is genuinely good (📄 READ):**

| Strength | Evidence |
|---|---|
| Clean Architecture is real, not decorative | `src/domain/`, `src/application/use-cases/`, `src/infrastructure/`, `src/interface/` — 10 small use cases, **zero framework imports in `domain/`** |
| Dependency inversion via ports | 8 port interfaces (`domain/ports/*.js`); services (`PinataIpfsService`, `DeepFaceBiometricService`, `EthersBlockchainService`, `DidJwtCredentialService`) all implement a port |
| Composition root is correct | `infrastructure/config/container.js` is the only place that couples implementations |
| Domain logic is properly protected | `BiometricHash` uses **private class fields** (`#embedding`) — immutability enforced by the language |
| Typed error hierarchy with HTTP semantics | `domain/errors.js` — 7 error classes carrying `code` + `status`; `error-handler.js` maps them without leaking internals |
| Smart contract is thoughtfully designed | `TeamCardNFT.sol`: ERC-721 with **soulbound enforcement** (`_update` override + `approve`/`approveForAll` reverts), `Ownable` mint/revoke, on-chain status enum, 3 events |

**What pulls the score down (📄 READ / ✅ VERIFIED):**

1. **Two parallel implementations of the same system.** `backend/index.js` defaults to the clean architecture; `USE_OLD_ARCH=1` falls back to a **500-line monolith** `backend/routes.js` + 5 root-level modules (`identity.js`, `ipfs.js`, `init-db.js`, `migrate.js`, `utils.js`). Duplicated business rules, duplicated security posture — and both are live in the same repo. *Verified:* `index.js:3-13`.
2. **Schema owned by application startup.** `init-db.js` issues `CREATE TABLE IF NOT EXISTS` on every boot (`app.js:9, 92`). There are no versioned migrations for the clean-architecture schema (`migrate.js` is a 2-line ad-hoc ALTER).
3. **Layering leak in the entity.** `Athlete` holds both camelCase and snake_case accessors (`schoolId || school_id`) — a mapping concern living in the domain model.
4. **Frontend is a single-tier CRA app.** No state management, no API client layer, `fetch` called inline in 7 components against one hardcoded default URL (`apiConfig.js`).
5. **Mobile is an unbuildable draft.** `mobile/` contains only `lib/main.dart` + `lib/scanner_page.dart`; **no `pubspec.yaml`, no platform folders**. `scanner_page.dart` imports `mobile_scanner`, `connectivity_plus`, `shared_preferences` — none declared. *Verified:* `git ls-files mobile` → 2 files only.

**Design strengths worth keeping:** the port/adapter split is exactly what will let you swap Pinata → self-hosted IPFS, or DeepFace → a certified vendor, without touching business logic. Do not refactor this away.

---

### C2 — Test Coverage & Quality — 52/100 (raw 2.6, weight 15%)

**Verified facts:**

- ✅ **40 domain tests pass** in 35 ms, with **96.4% statement coverage** on domain logic. These are genuinely good tests: they cover eligibility boundaries (age 9/10/18/19), embedding dimension mismatch, DID null/empty/malformed, and error hierarchy.
- 📄 14 additional API test cases exist across 6 files (`test/api/`), all of which **`ctx.skip()` when no database is available** (`helpers/setup.js:50-54`) — i.e. in most local and CI-failure scenarios the suite reports **"passing" while testing nothing**.
- ✅ **No test exercises the highest-risk path at all.** There is no test that registers an athlete end-to-end. A grep of `backend/src` for `RegisterAthleteUseCase` in tests returns nothing — the biometric pipeline, IPFS upload, VC issuance and minting are **entirely untested**.
- ✅ **Frontend tests are effectively zero.** `src/components/__tests__/` contains 2 files totalling 33 lines (`App.test.js` 12 lines, `Navbar.test.js` 21 lines). No tests for `RegistrationForm` (287 lines), `VerificationPage`, `FraudAlertPanel` or `TeamCardPage` — the four screens that carry the product's risk.
- ✅ **Contract tests do not run.** `npm run test:contracts` requires `npx hardhat test`, which fails because the Hardhat toolchain itself is broken in this environment (see 2.4 / C6). `test/Lock.js` is also still present — **leftover Hardhat boilerplate**, not product code.
- ✅ **Coverage thresholds are aspirational.** `backend/TESTING.md:220` sets targets (>80% domain / >60% application / >40% infrastructure). Measured: **domain 96% (met)**, application and infrastructure **unmeasured and largely uncovered**.

**Interpretation:** you have excellent tests for the parts that were easy to test (pure functions) and no tests for the parts that can lose money or data. The 96% coverage figure is real but **misleading if quoted to a shareholder without this qualification**.

---

### C3 — Security Engineering — 29/100 (raw 1.4, weight 20%)

This is the **most serious** category. Findings are ordered by severity. Every one is 📄 READ with a file citation.

#### S1 — CRITICAL: No authentication or authorisation anywhere
`src/interface/routes.js` has **zero** auth middleware. A grep for `authoriz|jwt|bearer|role|apiKey` across `controllers/`, `middleware/` and `routes.js` returns **no matches** (✅ verified). Consequences:

| Endpoint | Exposed capability |
|---|---|
| `POST /api/register-athlete` | **Anyone on the internet** can mint a DID, a signed Verifiable Credential, and an on-chain NFT for a fictional child |
| `POST /api/flag-athlete/:did` | **Anyone can revoke any athlete's credential** — the exact fraud vector the product exists to prevent, reversed |
| `GET /api/athletes`, `/athlete/:did`, `/logs/:did`, `/activity-log`, `/revoked-athletes` | Enumerates every child's name, DOB, school, sport and DID |
| `GET /api/dashboard-stats` | Aggregate counts |

There is no "school official" concept, no organiser credential, no admin role — despite the README describing registration by *"School or tournament officials"*. `actor_id` on flagging is taken **from the request body** (`admin-controller.js:11`), so the audit trail records whatever the caller claims.

#### S2 — CRITICAL: Athlete private keys stored in plaintext, and returned by the API
`register-athlete.js:85` persists `identity.privateKey`; `init-db.js:26` declares it `TEXT NOT NULL`; `postgres-athlete-repository.js:24` writes it unencrypted. The `Athlete` entity reads it back into memory on **every** `findByDid` (`athlete.js:19`) and it is excluded from `toJSON()` only by accident — any future field spread leaks it. A database compromise equals **full impersonation of every athlete identity**.

Worse: the key is **unused**. Nothing in the codebase signs with an athlete key after registration, so the optimal remediation is *deletion*, not encryption.

#### S3 — CRITICAL: Privacy policy makes materially false security claims
`frontend/src/components/PrivacyPolicy.js` states, as fact:
> *"We use strong encryption to protect all sensitive data"* (line 10)
> *"Your selfie is converted to a secure biometric hash — **no raw images are stored**"* (line 13)
> *"Uploaded birth certificates … are **encrypted**"* (line 16)
> *"All actions … are **immutably** logged"* (line 19)

None of these is true in the implementation:
- No encryption at rest anywhere (no KMS, no row-level crypto, no disk encryption evidence).
- **The raw selfie is pinned to IPFS** (`pinata-ipfs-service.js:20`) and its CID is stored and **served to the frontend** in the IPFS metadata (`register-athlete.js:120`, `athlete.js:65`).
- **The raw birth certificate is pinned to IPFS** (`pinata-ipfs-service.js:17`) and referenced in public metadata (`pinata-ipfs-service.js:28`).
- A crypto hash plus an IPFS CID pointing at a public gateway is **not** privacy protection. This is a **material misstatement in a document the user must accept to register**.

#### S4 — CRITICAL: Biometric and identity documents committed to public IPFS
The public IPFS network is a **permanent, unauthenticated, replicating** store. Pinning a child's face and birth certificate there is **irreversible**. It is also incompatible with every retention/erasure obligation in Zimbabwe's Data Protection Act [Chapter 10:27] and POPIA — data that cannot be deleted cannot lawfully be processed on a consent or contract basis. **This is a legal exposure, not merely a technical one.**

#### S5 — HIGH: Blockchain binding is broken, so on-chain state cannot be trusted
`ethers-blockchain-service.js:17-25` calls `mintCredential(athleteAddress, …)` passing the **DID string** (`did:ethr:0x…`) as the `address` argument. The contract signature is `mintCredential(address to, …)`, so the transaction **reverts**. Registration swallows it (`register-athlete.js:141-144`, `console.error('NFT minting error (non-fatal)')`), so **every athlete is silently registered with a null `nft_token_id` and no on-chain credential** — while the UI presents the blockchain as the trust anchor. Separately, the biometric hash is stored on-chain as the constant `ethers.encodeBytes32String('biohash')` with a comment explaining it, not as the real value.

#### S6 — HIGH: Biometric pipeline has no liveness check and an uncalibrated match threshold

The face service (`backend/face_service/app.py`, 82 lines) calls `DeepFace.represent(..., model_name='Facenet')` with **no `enforce_detection`**, no liveness/spoof detection, no minimum face-size or image-quality gate, and no input validation on `/compare-embedding` (`data['new_embedding']` is dereferenced unguarded → 500 on malformed input). Three consequences:

1. **A photo of a photo enrols successfully.** Nothing distinguishes a live face from a printed or screen-displayed one, so the core fraud — an adult enrolling as a 15-year-old — is only as hard as obtaining a photograph.
2. **The duplicate threshold (10.0) was never calibrated.** It appears as a hardcoded default in `biometric-hash.js:5`, `app.py` (`threshold = 10.0`) and `routes.js`. The inline comment in `app.py` (*"Lower is stricter"*) shows the value is a guess. Set too permissively it **rejects legitimate first-time registrants as "duplicates"**, silently excluding real children from sport; set too strictly it fails to catch the cheats. Choosing it requires a ROC curve over Facenet embeddings of this age group — none exists in the repo.
3. **The endpoint is openly callable.** `CORS(app)` with no origin restriction and no API key on port 5001 (`app.py`).

#### S7 — HIGH: Face service is a non-deterministic, mis-wired dependency
`environment.js:29` defaults `FACE_SERVICE_URL` to `http://localhost:5001` and **production `render.yaml` never sets it at all** — so the deployed backend points at `localhost` and biometric enrolment fails unless the variable is set by hand in the Render dashboard. Separately, the DeepFace model weights (`.deepface/weights/`, gitignored) are **downloaded at deploy time** by `download_deepface_weights.py`, with no pinned model version or checksum — two servers can therefore produce **different embeddings from the same face**, breaking duplicate detection across instances.

#### S8 — MEDIUM: Audit "trail" is not tamper-evident
`postgres-log-repository.js` hashes each entry with `sha256(JSON.stringify(entry))` and pins it — but the hash is never chained to the previous entry and never re-verified. An actor with database write access can alter history and, optionally, re-pin. The policy claims "immutable" (S3).

#### S9 — MEDIUM: Unsafe random / insecure ID generation
The dependency audit flags `form-data` (critical: *unsafe random function for boundary selection*) on the biometric upload path, and `nanoid` (high: *predictable results*). Cryptographic identifiers are generated by libraries with known weak randomness.

#### S10 — MEDIUM: DID value object is not used where it matters
`DID` exists, is well-tested (9 tests) — and is **only** used by a route validator. `VerifyAthleteUseCase` passes raw strings straight to the repository. The strongest piece of your identity code is effectively decorative.

#### S11 — MEDIUM: CORS
Production origin is configured with a **trailing slash** (`render.yaml:29`: `https://age-cheat-zim.vercel.app/`). Browsers send `Origin` **without** a trailing slash, so the comparison fails and the deployed frontend is likely to be blocked (or the server is running with a permissive fallback). 📄 Read-only; not verifiable without the live deployment.

**Score rationale:** architecture-grade security *ideas* are present (DIDs, VCs, soulbound NFT, error-safety), but none of the enforced controls exist (authn, authz, encryption, erasure, real audit integrity). **Raw 1.4.**

---

### C4 — Data Protection & Privacy Compliance — 29/100 (raw 1.4, weight 20%)

| Requirement | Zimbabwe DP Act [Ch. 10:27] / POPIA | Current state | Score |
|---|---|---|---:|
| Lawful basis & purpose limitation | Explicit, documented, per-purpose | Single checkbox → one vague `consent_given` log line fired **server-side by the API**, not by the user (`register-athlete.js:98-103`, `verify-athlete.js:32-37`) — **consent is fabricated, not captured** | 1 |
| Data minimisation | Only necessary data; no surplus PII | Raw face image **and** raw birth certificate published to IPFS; both are private documents of a minor | 1 |
| Special-category / children's data | Explicit protections, DPO, DPIA | No DPIA, no DPO named, no parental/guardian consent pathway — athletes are **10–18 years old** | 1 |
| Security safeguards | Encryption at rest & transit, access control | No auth (S1), no encryption (S2), keys in plaintext | 1 |
| Retention & erasure | Defined schedule; enforceable right to deletion | **Erasure is technically impossible** after IPFS pinning + on-chain anchoring | 1 |
| Transparency | Accurate, current privacy notice | Notice is materially false (S3) | 1 |
| Accountability & audit | Verifiable processing records | Hash-pinned but not chained; claims "immutable" falsely | 2 |
| Cross-border transfer | Lawful basis for transfer | Pinata (US) + Polygon public chain: no transfer mechanism documented | 1 |

**This is the single largest risk to the business, not to the code.** Ministry/federation adoption is a procurement process with a mandatory DPIA. Presenting today's system to a ministry would fail that gate on two counts alone (minors' biometrics in public IPFS; no erasure capability).

---

### C5 — Reliability & Operability — 38/100 (raw 1.9, weight 10%)

| Finding | Evidence | Impact | Score |
|---|---|---|---:|
| **Millisecond rate limiter on a free cold-start backend** | `app.js:31-46` — `windowMs: 60 * 1000`, `100` and `10` req/min | A verify burst at a tournament (50 officials scanning in a 3-minute window) trips the limiter; combined with 5–30 s free-tier cold starts (`Free-Tier-Hosting-Checklist.md:11`), the product **fails exactly when used** | 1 |
| **Online verification depends on live external calls** | `verify-athlete.js` → DB; health check calls face service and RPC on every probe (`app.js:49-79`), no caching, no circuit breaker | Degraded provider = degraded verification | 2 |
| **Synchronous multi-provider registration** | `register-athlete.js`: IPFS upload → DeepFace extract → full biometric table scan → VC sign → DB write → IPFS pin → chain mint (sequenced, blocking) | 8 s p95 × 3 providers = a registration that times out at the browser; no queue, no idempotency key | 1 |
| **O(n) biometric scan per registration** | `findAllWithBiometrics()` then an in-memory loop (`register-athlete.js:38-51`) | Linear growth; at 50k athletes, every enrolment reads and parses every fingerprint embedding | 2 |
| **Startup-coupled schema** | `app.js:92` → `createAndSeed()`; `process.exit(1)` on failure (line 99) | Any migration failure = total outage; no rollback | 1 |
| Operational assets | `/api/health` with 3 downstream probes; structured `pino` logs; rate limiting; `.env.example`; Docker Compose; `render.yaml`; free-tier cost checklist | Genuinely above-average for an MVP | 3 |
| ⚠️ Unproven | Uptime, p95 latency, error rate, backup restore test, RTO/RPO | **No monitoring/alerting, no SLO, no tested backup** in repo | 1 |

**The reliability story is the easiest to fix and the most persuasive to a shareholder** — a 429 on a verify endpoint during a match is a public failure.

---

### C6 — Dependency & Build Hygiene — 29/100 (raw 1.4, weight 5%)

**✅ Verified — `npm audit --omit=dev` on the backend:**

| Severity | Count | Notable packages |
|---|---:|---|
| **Critical** | **3** | `form-data` (unsafe random — biometric upload path), `protobufjs` (code injection), `proxy-addr` (IP spoofing → defeats rate limiting) |
| **High** | **15** | `axios` (**SSRF**), `multer` (**DoS**, unhandled exception on malformed upload), `ipfs-http-client`, `undici` (unbounded decompression), `body-parser`, `path-to-regexp`, `ws`, `ip-address` |
| **Moderate** | 7 | `ethers` (via `ws`), `@openzeppelin/contracts` (out-of-bounds read, **<5.4.0**), `qs`, `@fastify/busboy` |

Critical detail: **`multer` (high) and `form-data` (critical) are on the unauthenticated file-upload endpoint.** An anonymous client can upload a malformed multipart request to `/api/register-athlete` — the DoS surface is public.

**Build toolchain is broken (✅ verified):**
- `npx hardhat compile` → **`Error: Cannot find module './_baseUniq'`**. The smart-contract compile step in `ci.yml:110-124` **cannot pass**. Contract changes therefore ship unverified.
- `test/Lock.js` — Hardhat sample-contract tests still in the repo.
- `ipfs-http-client`, `axios`, and `@pinata/sdk` are installed but **`axios` is never imported** (`grep` of `backend/src` returns no `require('axios')`); `ipfs-http-client` is carried solely as a transitive liability. Obsolete dependency surface = obsolete attack surface.
- Root `package.json` declares exactly one dependency (`uuid`); `docker-compose.yml` publishes Postgres on `5433` with `admin/password`.
- `backend/.env.example:23` ships a well-known public test private key (`0xac09…ff80`) as a template default — a developer who copies it into `.env` and funds it loses those funds. (Git-history scan found **no live secrets**; ✅ verified.)
- `frontend/frontend/package-lock.json` — a stray nested lockfile is tracked.

**✅ Verified — CI parity gap:** CI runs `npm run build` with `CI=true` set by the runner, which promotes CRA warnings to errors. CI **fails**; locally the same build **passes**. The pipeline has therefore been red on `main` for the warnings in C7 — meaning the green "CI" signal the team relies on is not meaningful.

---

### C7 — Delivery Pipeline & DevOps — 52/100 (raw 2.6, weight 10%)

| Present ✅ | Missing / broken |
|---|---|
| 6-job GitHub Actions pipeline (`ci.yml`) | Contract compile job broken (C6) |
| Postgres service container for integration tests | Frontend build job red under `CI=true` (verified) |
| Separate lint / domain-test / integration-test jobs | Tests skip silently without DB (`helpers/setup.js:50-54`) |
| `render.yaml` with secrets marked `sync: false` | **No deployment job** — nothing in the pipeline deploys, so deploys are manual and unreproducible |
| `vercel.json`, `docker-compose.yml` | **No staging environment** distinct from production |
| `.env.example` discipline | **No backup/restore procedure**, no rollback, no incident runbook |
| | **No dependency scanning** (`npm audit`/Dependabot) in CI — hence 18 critical/high vulns |
| | **No secret scanning** in CI |
| | **No container/artefact build** for the face service beyond `docker-compose` |

**Interpretation:** the *shape* of a professional pipeline is there; the *guarantees* are not. A red pipeline that nobody acts on is worse than no pipeline, because it creates false confidence.

---

### C8 — Documentation & Knowledge Transfer — 36/100 (raw 1.8, weight 5%)

| Document | Assessment |
|---|---|
| `README.md` (15 lines) | 📄 States mission and 5 MVP goals. **No setup, no architecture, no API reference, no environment matrix.** A new engineer cannot onboard from it. |
| `backend/TESTING.md` (221 lines) | **Excellent** — test layers, commands, coverage targets, mocking patterns. The best document in the repo. |
| `backend/README.md`, `frontend/README.md` | Short; frontend is CRA boilerplate. |
| `Free-Tier-Hosting-Checklist.md` | Good operational intent; written against **Railway** while the actual config is **Render** (`render.yaml`) — already stale. |
| `dr.mdc`, `.cursor/rules/*.mdc`, `.kombai/` | AI-assistant context files (4 rules files). Useful internally; not product documentation. |
| **Absent** | Architecture diagram / ADRs, API contract (OpenAPI), data-flow diagram showing **where a child's face is stored**, security model, DPIA, threat model, incident runbook, changelog, deployment runbook, contributor guide, licence file. |
| Governance | `package.json`: `author` empty, `description` empty, `license: ISC` chosen by default — no explicit IP licence statement for a system intended for schools and federations. |

---

## 4. Risk Register (ranked by exposure)

| ID | Risk | Likelihood | Impact | Severity | Evidence |
|---|---|---|---|---|---|
| R1 | **Unauthorised credential issuance or revocation** by any internet user | High | Catastrophic (product's trust premise inverted) | **Critical** | S1 |
| R2 | **Unlawful processing of minors' biometrics** (public IPFS, no DPIA, no erasure) | High | Catastrophic (regulatory, reputational, procurement-blocking) | **Critical** | S3, S4 |
| R3 | **Database breach exposes athlete private keys** | Medium | Catastrophic (mass identity compromise) | **Critical** | S2 |
| R4 | **Published privacy claims are false** — consumer/regulator misrepresentation | High | Severe (legal + trust) | **High** | S3 |
| R5 | **Biometric DoS / crash via unauthenticated malformed upload** | High | Severe (service outage) | **High** | C6 |
| R6 | **Verification unavailable during tournaments** (rate limiter + cold starts) | High | Severe (public failure at the moment of use) | **High** | C5 |
| R7 | **On-chain anchoring silently absent** — every credential unanchored | Certain | High (integrity claim unsupported) | **High** | S5 |
| R8 | **Fraudster enrols with a photo of a different child** (no liveness, no spoof check) | High | Severe (defeats the product's purpose) | **High** | S6 |
| R9 | **Legitimate children rejected as "duplicates"** (uncalibrated 10.0 threshold) | Medium | Severe (exclusion, reputational) | **High** | S6 |
| R10 | **Registration collapses under multi-provider failure/timeout** | Medium | Moderate | Medium | C5 |
| R11 | **Contract changes ship uncompiled** (broken Hardhat toolchain) | Certain | Moderate | Medium | C6 |
| R12 | **Knowledge concentration** — undocumented system, dual architectures | High | Moderate | Medium | C8, C1 |

---

## 5. Maturity Verdict

| Dimension | Verdict |
|---|---|
| **Is it a real system, not a mock-up?** | **Yes.** Clean architecture, real DID/VC signing, real ERC-721 soulbound contract, 40 passing unit tests, working builds. |
| **Is it pilot-ready?** | **Yes, but only a closed, supervised pilot**: no public network exposure, synthetic or consenting-teen data only, liveness gap (R8) disclosed to pilot partners in writing. |
| **Is it production-ready?** | **No.** Blocks: R1–R4 (all Critical). |
| **Would it pass a ministry / federation procurement review?** | **No.** No DPIA, no authn, no erasure path, false privacy notice. |
| **Overall maturity** | **41.4 / 100 — Level 2.1 of 5 ("Initial → Repeatable")** |

### Fastest-return remediation sequence
Ordered by *risk retired per engineering day*:

1. **Delete the private-key column and the raw-ID pins** (1 day; retires R3, most of R2). Erase existing keys; replace IPFS document pinning with encrypted object storage + CID of ciphertext.
2. **Add authentication + role separation** (3–4 days; retires R1): school-official account model, organiser verify-only, admin revoke. Server-derived `actor_id`.
3. **Rewrite the privacy notice to the truth, then close the gaps it names** (1 day for accuracy; then keep it true). This is the cheapest credibility win available.
4. **Fix the upload path hardening + upgrade `multer`/`form-data`/`axios`** (1–2 days; retires R5, the largest share of C6).
5. **Replace the per-minute limiter with tiered + allowlisted verify** (1 day; retires R6).
6. **Fix the address/DID contract binding and surface minting failure** (1–2 days; retires R7).
7. **Add liveness detection and calibrate the duplicate threshold** (3–5 days; retires R8, R9 — this is what makes the product *work*, not just run).
8. **Stand up a DPIA, retention schedule and deletion workflow** (ongoing; unlocks procurement).
9. **Repair the toolchain: hardhat, `CI=true` build, add `npm audit` to CI** (1 day; retires R11 and prevents regression).
10. **One end-to-end registration test and one verify test** (2 days; closes the C2 blind spot on the highest-risk path).

---

## 6. Reproduction Commands

```powershell
cd backend; npm run lint                          # pass
cd backend; npm run test:domain                   # 40 passing
cd backend; npx c8 npm run test:domain            # 96.4% statements (domain only)
cd backend; npm audit --omit=dev                  # 3 critical / 15 high
cd backend; npx hardhat compile                   # FAIL: Cannot find module './_baseUniq'
cd frontend; npx --no-install eslint src/         # 0 errors, 4 warnings
cd frontend; $env:CI='true'; npx react-scripts build   # FAIL: warnings-as-errors
cd backend; node -e "const c=require('./src/infrastructure/config/container');const u=c.athleteController.registerAthleteUseCase;['ipfsService','credentialService','blockchainService'].forEach(k=>console.log(k,u[k]?'wired':'NULL'))"
```

---

*Audit prepared from repository state at commit `f8ab35f` on 1 December 2026. Findings are reproducible from source and the commands above. Items marked ⚠️ ASSUMED require production access or legal review to confirm.*
