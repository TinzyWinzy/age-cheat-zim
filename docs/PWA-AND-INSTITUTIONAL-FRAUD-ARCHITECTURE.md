# PWA & Institutional-Grade Fraud Architecture

**Subject:** What it takes to make AgeTrust an installable application with institutional-grade identity assurance
**Date:** 1 December 2026
**Companion to:** `EXECUTIVE-SUMMARY-SHAREHOLDERS.md` and `MATURITY-AUDIT-2026-12-01.md`
**Audience:** Board, CTO, engineering leads, and any partner asking "can we just use the website on a phone?"

---

## 0. The question, and the answer

> *"Can we make this a PWA with higher-level capabilities, and what do we need for facial recognition, birth certificate identification, anti-fraud — we are trying to catch a cheater, so we need institutional-grade flows?"*

**A Progressive Web App is the right delivery vehicle for two of the three populations we serve — and the wrong one for the third.**

| Population | Who they are | Volume | PWA fit |
| --- | --- | --- | --- |
| **Consumers** | Parents/guardians, athletes, spectators checking a team card | Very high | ✅ **Ideal.** No app-store barrier on Android, installable, offline-capable. |
| **Field operators** | Match officials, gate stewards, tournament volunteers | High, seasonal, high turnover | ✅ **Good.** PWA + QR scanning + offline queue is genuinely the right tool. |
| **Enrolment authorities** | School heads, DHA/ZIMRA officers, federation registrars | Low volume, **highest assurance** | ❌ **No.** Requires native hardware access that browsers do not have. |

The cheater enters through exactly one door: **enrolment**. That is the low-volume, high-assurance population. So the honest answer is:

> **Build the PWA. It will not, and cannot, catch the cheater on its own.** The enrolment path must be a native application that can perform liveness detection and (where the document supports it) chip reading — because the only two controls that defeat a determined identity fraud are unavailable in a browser tab.

This document specifies both halves, and the trust architecture that binds them.

---

## 1. Why a PWA alone cannot be institutional-grade

These are not "features we haven't built yet." They are capabilities the web platform does not expose. Presenting a browser-based flow as institutional-grade would be a repeat of the privacy-notice problem in the maturity audit (§4.3 of the executive summary): a claim the system cannot honour.

### 1.1 No liveness detection on iOS, ever

Liveness (proof that a real, present, three-dimensional human is in front of the camera) is the single control that defeats the most common attack on any age-verification system: **a photograph of a different person**.

To detect a presentation attack you need some combination of:

| Signal | What it needs from the platform | Browser availability |
| --- | --- | --- |
| Active challenge-response (turn head, blink, smile) | Camera frames + face landmarks | ✅ Works |
| Passive texture / moiré / screen-glare analysis | Full-resolution sensor frames, no re-encode | ⚠️ Degraded |
| Depth / TrueDepth / structured light | **Native depth API** | ❌ iOS: never. Android: limited |
| IMU correlation (face motion ↔ device motion) | `DeviceMotionEvent` at high rate | ❌ **Not available to web pages on iOS** |
| Certified PAD (ISO/IEC 30107-3 Level 2) | Vendor SDK, attestation | ❌ No browser PAD certification exists |

**The strategic point:** a challenge-response ("turn your head left") *raises the bar* but is defeated by a video replay on a phone held up to the camera. It is not a certified presentation-attack defence. If we sell "verified identity" to a federation and a 17-year-old beats it with a two-second video, we have sold a false assurance — which is a legal and reputational exposure, not a technical bug.

On Android, Chrome can reach ML Kit's face detection through WebAssembly; that gives us a *useful* anti-fraud signal. On iOS it does not. **A control that is present on 88% of devices and absent on 12% is not a control — it is a bypass, and attackers find it in days.**

### 1.2 No NFC document-chip reading in the browser on iOS

The strongest non-biometric identity check available on the continent is the **ICAO 9303 e-Passport chip**. Zimbabwe issues a biometric passport; the chip is signed by the issuing authority and read via NFC. A chip read is:

- **Unforgeable** — you cannot copy the issuing authority's signature;
- **Bound to a physical document** that is hard to counterfeit;
- **Verifiable offline** against the CSCA master list.

**Web NFC does not exist in Safari and is disabled by default in Chrome (`#web-nfc` flag).** Therefore **chip reading is a native-only capability, full stop.** See §4 for which Zimbabwean documents this applies to, and what to do where it doesn't apply.

### 1.3 No access to institutional document-reader hardware

At scale, enrolment is done with a proper reader: a 600–1200 dpi scanner with UV and IR illumination that looks for:

- **UV reaction** in the paper and the security thread;
- **IR absorption** revealing the "ghost image" and the laminate;
- **Microprint** legibility;
- **Glue-line / laminate continuity**;
- **Retro-reflective features (OVI/OVVI)** that shift colour with angle.

A phone camera cannot see UV at all. Any "document authenticity" claim made through a browser is a claim about *pixel forensics only*, which detects cheap Photoshop jobs and nothing else.

### 1.4 Push notifications on iOS are unreliable

iOS 16.4+ supports Web Push for home-screen PWAs, but with no background sync and aggressive eviction. **Fraud alerts are time-critical** (a suspect is at the gate now). Alerts must go over a channel with delivery guarantees: SMS, WhatsApp Business, or a native push channel.

### 1.5 What the PWA *does* do exceptionally well

To be clear about the value: this is not a weak option, it is the strongest option for the field.

| Capability | Why it matters at a tournament | Built? |
| --- | --- | --- |
| **Installable, home-screen icon, full-screen** | No app store, no Play Store friction, no install instructions over the phone. | ✅ Shell (§7.3) |
| **Camera readiness pre-flight** | An official discovers a blocked camera **in the office, not at the gate**. | ✅ `useCameraReadiness` |
| **Offline verification of a cached credential** | The verify response is cached network-first; a repeat check at a venue with no signal still returns the last record — marked **stale**, with its age. This directly addresses audit finding R6. | ✅ `src/sw.js` |
| **Stale results are visibly stale** | Never a silent green "Eligible" from a two-day-old cache. | ✅ Verification page |
| **Updatable instantly** | No store review. A rule change or a fraud advisory propagates to every official in minutes. | ✅ |
| **Works on a $60 Android phone** | Cost matters for a school-level rollout across Zimbabwe. | ✅ |

**Not yet built, and not claimed:** a signed offline *queue* of verifications (needs device keys, §6.2), QR *scanning* (the page accepts a typed or pasted DID; camera access is checked, not yet used to decode), and roster pre-fetch for a whole fixture. These are P1 increments, not prerequisites for the installable shell.

---

## 2. The trust architecture that makes this institutional-grade

The PWA and the native app are *clients*. What makes the system institutional is the **enrolment trust chain** behind them. Three independent rootings, each answering a different cheating strategy.

```text
                       ┌──────────────────────────────────────────┐
                       │  THE CHEATER'S THREE ATTACKS             │
                       ├──────────────────────────────────────────┤
                       │ A. Wrong person     (an older athlete or │
                       │    an adult enrols as a 14-year-old)     │
                       │ B. Wrong document   (a forged or altered │
                       │    birth certificate)                    │
                       │ C. Wrong process    (a corrupt official  │
                       │    overrides the system)                 │
                       └──────────────────────────────────────────┘

  Defence against A         Defence against B          Defence against C
  ─────────────────         ─────────────────          ─────────────────
  BIOMETRIC IDENTITY        DOCUMENT AUTHENTICITY      INSTITUTIONAL
  + LIVENESS                + CIVIL REGISTRY CHECK     ACCOUNTABILITY
  (native SDK, §3)          (DHA/ZIMRA API, §4)        (§5)

  Root of trust:            Root of trust:             Root of trust:
  the person's face,        the State's register       the issuer's
  proven live               of who was born when       registered identity
        │                          │                          │
        └──────────────┬───────────┴──────────────────────────┘
                       ▼
            ┌───────────────────────┐
            │  ISSUANCE DECISION    │   ← dual control (§5.3), risk engine (§6)
            └───────────────────────┘
                       ▼
        Verifiable Credential + soulbound NFT
        (only the *claim* is public; no biometrics, no documents)
                       ▼
        Field verification: PWA, offline-capable, QR/DID + 1:1 face check
```

**Design principle: separate the root of trust per attack, so no single failure is fatal.** Today, one unauthenticated endpoint and one uncalibrated face threshold carry the whole product (audit S1, S6). The architecture above means:

- A leaked API key does not let you forge a credential (dual control, §5.3).
- A stolen document does not let you enrol (civil registry check).
- A corrupt official cannot fabricate a registration (counter-signature + anomaly detection).
- A breached database does not leak faces (embedding-only storage + templates in KMS).

---

## 3. Facial recognition — what we need, concretely

### 3.1 The current state, for contrast

Read from `infrastructure/services/deepface-biometric-service.js`, `domain/value-objects/biometric-hash.js` and `application/use-cases/register-athlete.js`.

| Today | Requirement |
| --- | --- |
| DeepFace `Facenet` via a Docker sidecar, no auth, CORS open (audit S6, S7) | Certified vendor SDK or self-hosted model with pinned version + checksum |
| Euclidean distance against a threshold of `10.0`, described in the code as a guess | ROC-calibrated threshold **per model and per age band**, with evidence retained |
| No liveness, no quality gate | ISO/IEC 30107-3 tested PAD, quality gate rejecting blur/occlusion/glare |
| 1:N duplicate check runs `findAllWithBiometrics()` then a linear loop over every athlete on **every** registration (audit C5) | ANN index; 1:N only inside the candidate cohort |
| Duplicate check only; **no 1:1 comparison exists in the verify path at all** | Full lifecycle: enrolment 1:N, field 1:1, continuous re-checks |
| Embedding stored as a JSON string alongside PII | Encrypted template with per-record key, in a KMS-backed store |

Two facts worth stating plainly to the board, because they change what "biometric verification" means today:

1. **`GET /api/verify/:did` performs no biometric check whatsoever.** It looks up the athlete, computes an age, and returns eligibility. The face is used **only** at registration, to reject duplicates. Nothing at the gate compares the person to the credential.
2. A duplicate match throws `DuplicateBiometricError` and **fails the registration**. There is no adjudication path — the child is simply rejected. That is audit risk R9 (a legitimate child excluded) happening silently.

### 3.2 Three distinct face operations, three different requirements

Do not conflate them. They have different error costs and therefore different calibration.

| Operation | Where | Frequency per athlete | Success metric that matters |
| --- | --- | --- | --- |
| **1:N duplicate de-duplication** | Enrolment only | Once (plus re-check on every new enrolment) | **FAR < 0.1%** at the operating point; a false match is a *false accusation* |
| **1:1 liveness-bound enrolment** | Enrolment only | Once | **FRR < 3%** for 10–18 year olds; PAD rejection > 99% |
| **1:1 field verification** | At the pitch/gate | Every event | **< 2 seconds**, works offline-prepped, FRR < 1.5% |

The 1:N case is the one that will get us into trouble in public. **A duplicate match is an accusation of cheating against a named child.** If we tune for detection, we will accuse innocent children (audit risk R9 — "legitimate children rejected as duplicates" is already rated Severe). The correct institutional flow is therefore:

> **A 1:N match never blocks. It creates a case for human adjudication** (§6.3). The system must be able to *explain* its match: score, model, threshold, the two embedding photographs side by side, and a full audit record — so an appeal is answerable.

### 3.3 Why deep models, not DeepFace Facenet

`Facenet` (2015, Inception-ResNet-v1) was trained on VGGFace2/300W, an **adult-centric** corpus. Its accuracy on **children aged 10–18 is materially worse**, and worse still on:

- Zimbabwean/African faces (under-representation in training data);
- children whose appearance changes substantially year-on-year;
- children whose enrolment photo is a school ID photo taken months ago.

This is a known, documented effect in the NIST FRVT **children's-face** and demographic-differential work: error rates for some demographic cohorts run roughly an order of magnitude worse than others. **We should require a model that has been evaluated on those cohorts, and require that evaluation from the vendor in writing.**

> **Actionable:** before committing to a vendor, run a **local shadow evaluation** on consenting volunteers from the actual age range and demographics, and purchase the vendor's NIST/FRVT results **for children specifically**, not the headline adult number. A vendor that cannot produce a children's-cohort result is not a candidate.

### 3.4 Vendor options and the sovereignty trade-off

| Option | Liveness / PAD | Accuracy on children | Cost | Sovereignty | Verdict |
| --- | --- | --- | --- | --- | --- |
| **Regula Forensics** (native SDK) | ✅ Certified PAD + document forensics in one SDK | Strong, document-first | Licensing per device | Runs **on-device**; no cloud dependency | **Recommended if budget allows** — single SDK covers §3 and §4 |
| **African-market identity vendors** | ✅ | Trained on African cohorts | Per-verification | Cloud, often offshore | Strong accuracy argument; weak on sovereignty |
| **NEC / IDEMIA / Thales** | ✅ | Strongest at scale | Enterprise, slow to onboard | On-prem available | Right for **federation/ministerial scale**, not now |
| **Self-hosted InsightFace (ArcFace) + PAD model** | ⚠️ Must build/source PAD | Good, if you fine-tune locally | **Cheapest per check**, runs in-tenant | ✅ Full | **Recommended default for phase 1** — we can host, pin, measure, and replace it without a rewrite |
| DeepFace `Facenet` (today) | ❌ None | Poor on children | Free | ✅ | **Replace.** Keep only as a fallback adapter behind the existing port. |

**The architecture already protects us here.** `domain/ports/biometric-service.js` is a single interface with one implementation (`DeepFaceBiometricService`). Swapping vendor = one new file in `infrastructure/services/` and one line in `container.js`. **This is the single most valuable property in the codebase for this workstream, and it must not be compromised.** Keep *all* face logic behind that port, including liveness, quality scoring and template storage — never let a vendor SDK leak into `application/` or `domain/`.

### 3.5 Template protection — the part that keeps us out of court

Regulators increasingly treat **raw biometric templates as special-category personal data**, and Zimbabwe's Data Protection Act [Ch. 10:27] does not exempt them. We must be able to say, truthfully:

1. **No raw enrolment image is retained after the quality gate passes.** The image is processed on the device, the template extracted, the image discarded. (This makes the privacy notice's *"no raw images are stored"* claim — currently false, audit S3 — become true, which is a cheap credibility win.)
2. **The template is stored encrypted**, in a store separate from the identity record, with the key in a KMS and a per-record data key. A database dump yields no usable face.
3. **Templates are revocable.** Deleting the KMS key irreversibly destroys the ability to match that athlete, which is what makes a genuine erasure right possible.
4. **Matching happens either on-device (1:1) or in a controlled, audited service (1:N).** Never in the browser. A template in the browser is a template an attacker owns.

> **For the board:** points 1 and 3 are what convert "we hold children's biometrics" from a liability into a defensible, documented, erasure-capable process. They are also the two things a DPIA will ask about first.

---

## 4. Birth certificate identification — what we need, concretely

**This is where the product is weakest today and where the biggest win is available.** Right now the birth certificate is uploaded (`POST /api/register-athlete`, field `birthCertificate`, PDF, 10 MB limit) and pinned to public IPFS by `PinataIpfsService.uploadFiles`. **Nothing reads it.** The date of birth in the credential comes from the form field, typed by the registrant.

> The single most important sentence in this document: **today, the date of birth in the credential is self-declared. The system verifies a face against a face; it does not verify an age against anything. The cheater does not need to beat the face check — he only needs a birth certificate that says what he wants and a face that matches it.**

### 4.1 What a Zimbabwean birth certificate actually gives us

| Feature | Verification value | Browser-reachable | Native-reachable |
| --- | --- | --- | --- |
| **Document number** | High — the key to the civil registry | ✅ OCR | ✅ OCR |
| **QR code / barcode** (on the modern DHA-issued certificate) | **Highest available** — if it resolves to a signed registry record | ✅ **Scanable in a PWA** | ✅ |
| **Security features** (watermark, guilloche, microprint, UV, laminate) | High against physical forgery | ❌ No UV/IR in a browser | ✅ with a hardware reader |
| **NFC chip** | Absolute, if present and issued | ❌ **Never** | ✅ iOS/Android NFC |
| **Parent/guardian details** | Enables guardian-consent path (§5.2) | ✅ OCR | ✅ OCR |

Most Zimbabwean birth certificates are **paper, not chipped**. That is why browser-reachability of the QR code matters so much: *if* the QR resolves to a signed DHA record, a PWA can do a powerful check. Everything then hinges on one institutional question.

### 4.2 The institutional question that decides our architecture

> **Can the Department of the Registrar General (DHA) expose an API — or at minimum a signed offline extract — for a certificate-number lookup?**

| Outcome | What it means | What we build |
| --- | --- | --- |
| **A. Signed API lookup available** | The registrar is the root of trust. A certificate is authentic because the State says so. | Read cert number → call DHA → receive `{name, dob, sex, cert_no, signature}` → compare to OCR and to the form. **This is the institutional-grade path and nothing else comes close.** |
| **B. Bulk signed extract (periodic)** | DHA issues a signed, versioned data dump we hold and query offline. | Verify against the local copy + its signature; reconcile on each refresh. Slower to reflect recent births, acceptable for school-age cohorts. |
| **C. No API; QR only** | The QR on the document is signed by DHA but not resolvable online. | Verify the QR signature offline against DHA's public key. **Still strong** — it upgrades the document from "a picture" to "a signed statement". |
| **D. No cooperation at all** | We must verify without the registrar. | **Do not claim age verification.** Claim *identity verification + document consistency checks*, and route every registration through human adjudication (§6.3). This must be disclosed to partners honestly. |

**Recommendation: engage DHA now, in parallel with engineering.** This is a business-development dependency on the critical path, not an engineering one, and it is the difference between outcome A and outcome D. Outcome D is survivable but raises the assurance ceiling permanently — and it raises the cost of the manual adjudication queue by an order of magnitude.

### 4.3 What we build regardless of DHA outcome

A layered document pipeline, each layer producing evidence attached to the enrolment case:

```text
  Capture (native app, guided)
    ├─ 4-corner detection, glare/blur/exposure quality gate → reject & retry
    ├─ Page-cycle + perspective correction
    └─ Explicitly NOT stored (or stored encrypted, with consent, for the audit trail)
         ↓
  Layer 1 — Machine-readable extraction
    ├─ QR / barcode decode  → certificate number, DOB, sex       [strong, structured]
    └─ MRZ/OCR (name, DOB, cert no)                              [weak, error-prone]
         ↓
  Layer 2 — Arithmetic + internal consistency               ← CHEAPEST, BUILDS NOW
    ├─ DOB on document == DOB on form                          [catches the lazy cheater]
    ├─ DOB on document == DOB in DHA registry record           [if outcome A/B/C]
    ├─ Certificate number checksum / format validation
    ├─ Certificate number NOT already used by another athlete  ← duplicate-document attack
    └─ Age-vs-competition arithmetic (the Age value object already does this)
         ↓
  Layer 3 — Document forensics
    ├─ Watermark / guilloche presence
    ├─ Font consistency across the DOB field  (altered-date detection)
    ├─ JPEG/ELA anomaly map over the DOB region
    └─ UV/IR — native reader only, high-volume sites only
         ↓
  Layer 4 — Registry verification  (§4.2 A/B/C)
         ↓
  Enrolment assurance level  → drives the issuance decision (§5.3)
```

**Layer 2 is where the immediate ROI is.** It requires no vendor, no hardware and no DHA agreement, and it catches the majority of real-world cases: the athlete whose typed DOB does not match their own document, and the *same certificate used twice* — which is how one child's identity gets sold to another. **Build it before anything else in this section.**

### 4.4 Document retention

Per audit S4, documents must leave public IPFS immediately. Replacement:

- Encrypted object storage (e.g. S3-compatible with SSE-KMS, or MinIO on-prem), bucket in the same jurisdiction where possible;
- Per-record data key; the key ID, **never the document**, goes on-chain;
- Access requires an explicit, logged, time-boxed adjudication grant — not a standing permission;
- **Retention schedule**: deleted N days after enrolment decision, or at certificate expiry — whichever the DPIA stipulates. Retention must be an enforced job with an audit record, not a policy sentence.

---

## 5. Anti-fraud — the flows that actually catch a cheater

Detection is a by-product of good process design. This section is the process.

### 5.1 The seven cheater archetypes and the control for each

| # | Archetype | How it happens today | Control | Covered by the PWA? |
| --- | --- | --- | --- | --- |
| 1 | **The photograph** — a different, older child's photo | No liveness (audit R8) | Certified PAD at enrolment | ❌ Native only |
| 2 | **The borrowed document** — genuine cert, wrong child | Document is never read | Registry lookup + face-vs-registry-photo (§4.2) | ❌ |
| 3 | **The double registration** — one child, two identities | 1:N threshold uncalibrated (R9) | Calibrated 1:N **plus** document-number uniqueness **plus** guardian binding | ❌ |
| 4 | **The sold identity** — an adult re-uses a real certificate | Nothing binds the athlete to the guardian | Guardian identity verification + guardian-face 1:1 (§5.2) | ❌ |
| 5 | **The corrupted official** — a registrar overrides the system | `actor_id` taken from request body (audit S1) | Server-derived identity + **dual control** + anomaly detection (§5.3) | ❌ |
| 6 | **The substituted credential** — a valid VC shown for the wrong person | Verify endpoint returns identity only | **1:1 face check at the gate** + QR signature check | ⚠️ Not yet — §3.1 |
| 7 | **The age drift** — enrolled legitimately, ages out mid-season | Eligibility computed at verify time (already correct) | Season-aware eligibility + re-enrolment at age boundaries | ✅ **Yes** |

Note archetype 7: the `Age` value object already computes eligibility correctly at verification time (`isEligible()`, 10–18). This is a genuine strength — an athlete cannot "carry" a stale eligibility across a birthday. Test it and document it as a control.

**Read the last column honestly: the PWA, as built, closes exactly one of the seven archetypes.** That is the case for §7.1 P2. It is not a reason to withhold the PWA — it is a reason not to describe it as the fraud solution.

### 5.2 Guardian-binding — the control most systems miss

Athletes are 10–18. They cannot consent and they cannot be held to an identity claim. **Every enrolment must be bound to a verified adult guardian**, which gives us three cheap, powerful controls:

1. **Guardian identity is verified** (national ID + liveness). This makes attack #4 (sold identity) *require a real adult to commit the fraud in person* — a huge increase in the risk of getting caught.
2. **The 1:1 guardian ↔ athlete relationship is recorded**, so re-registration by a *different* guardian for the same child is an anomaly, not a normal event.
3. **It satisfies the children's-data requirement in the DPIA.** The audit (C4) scores "no parental/guardian consent pathway" at 1/5.

This is also the honest reading of Zimbabwean law: processing a minor's special-category data requires guardian authorisation, recorded as a specific, purpose-scoped consent — **not** the current server-side `consent_given` log line that `register-athlete.js` writes for every registration, which the audit correctly calls "fabricated, not captured."

### 5.3 Dual control on issuance — the control that stops archetype 5

Today, one unauthenticated `POST /api/flag-athlete/:did` revokes any child's credential (audit S1, risk R1: "the exact fraud vector the product exists to prevent, reversed").

Institutional rule: **no single human can issue or revoke an identity assurance claim on their own.**

| Action | Maker | Checker | Evidence required |
| --- | --- | --- | --- |
| Issue credential | Registrar (school head / federation officer) | Independent second officer | Assurance level from §4.3; mismatch with registry must be justified in writing |
| Override a duplicate match | Registrar | Adjudication panel | Dual photographic evidence; the 1:N cases are never auto-blocked |
| Revoke credential | Investigating officer | Panel chair | Reason code + evidence reference, both immutable |
| Re-admit after revoke | Panel chair | Federation secretary | Appeal minutes reference |

Every action carries a **server-derived** actor (from the authenticated session, never the request body), a reason code, and a hash-chain link to the previous entry. This closes audit S1 and S8 at the same time.

### 5.4 The risk engine — where the fraud signal actually lives

Individual checks produce evidence. **The risk engine turns evidence into a triage decision.** This is what "institutional-grade" really means in practice: institutions cannot review 40,000 enrolments by hand, so the system must surface the 40 that matter.

| Signal | Weight rationale | Source |
| --- | --- | --- |
| Document DOB ≠ form DOB | Near-decisive on its own | Layer 2 |
| Certificate number already registered | Near-decisive on its own | Layer 2 |
| Document number unknown to registry | High | Layer 4 |
| 1:N match score in the grey zone | High — but **adjudicate, never auto-reject** | Biometrics |
| Guardian seen with another athlete in last N days | Medium | Guardian binding |
| Registrar approving above their baseline rate | Medium | Accountability log |
| Enrolment within N days of a tournament | Medium — narrows the attack window | Process |
| Enrolment from a device/IP never seen for that school | Low | Device attestation |
| DOB changed anywhere in the chain | **Decisive** — freeze the case | Audit log |
| Document forensics anomaly over the DOB region | High | Layer 3 |

**Thresholds are governance parameters, not code constants.** They live in configuration with a version number, carry an owner's name, and every decision record cites the policy version in force. When a cheater beats a threshold, the incident review updates the policy version — and the audit trail shows every decision made under the old one. This is what makes a fraud programme defensible after the fact.

### 5.5 Tamper-evident audit chain

The audit log is currently hash-pinned but not chained (audit S8), so history can be rewritten. Required:

```text
entry_n.hash = H( entry_n.payload  ‖  entry_{n-1}.hash )
```

with a periodic anchor: the head hash of the chain, every N minutes, written on-chain to the soulbound contract. A verifier can then prove that the log excerpt they were shown matches the chain head that was published — even if the database operator is dishonest.

**This makes the "immutable audit" claim in the privacy notice true**, which is one of the materially false claims the audit flagged (S3).

---

## 6. The institutional flows

### 6.1 Enrolment (native app, highest assurance)

```text
Registrar authenticates (SSO + device attestation)
   ↓
Select school + competition + season (server-scoped; registrar cannot enrol outside their scope)
   ↓
GUARDIAN block
   ├─ Guardian national ID captured
   ├─ Guardian liveness check (native PAD)          ← presence of a responsible adult
   └─ Guardian consent captured per purpose, timestamped, bound to a specific consent text version
   ↓
ATHLETE block
   ├─ Birth certificate capture (guided, quality-gated)
   ├─ QR/barcode decode → cert number, DOB, sex
   ├─ Layer 2 checks: DOB vs form; cert number uniqueness
   ├─ [If DHA available] registry lookup → verified DOB + registry photo
   ↓
   ├─ Athlete face capture + liveness (native PAD)
   ├─ Quality gate; template extracted on-device; raw image discarded
   ├─ 1:1 athlete face vs registry photo (if available)   ← catches archetype 2
   └─ 1:N duplicate check in the candidate cohort          ← catches archetypes 3 & 4
   ↓
RISK ENGINE scores the case
   ├─ score < low      → auto-ready → second officer counter-signs → ISSUE
   ├─ score in the grey zone → ADJUDICATION CASE (documents held, athlete not rejected)
   └─ decisive signal  → FREEZE (dual-control review, guardian notified)
   ↓
Issuance: VC signed  +  soulbound NFT minted  +  chain-anchored audit entry
```

**Latency budget: 3–6 minutes per athlete, in one sitting.** This is acceptable for enrolments, which happen once. It is *not* acceptable at the gate — hence §6.2 is designed differently.

### 6.2 Field verification (PWA, offline-capable)

What exists today, end to end:

```text
Official opens the installed PWA (or the mobile site)
   ↓
"Verify ID" → enter or paste the athlete's DID
   ├─ Service worker intercepts GET /api/verify/:did
   ├─ Online: NetworkFirst, response cached (5s network timeout)
   └─ Offline: last cached response for that DID, or an explicit OFFLINE error
   ↓
Page renders eligibility: Eligible / Ineligible / Revoked
   ├─ If the cached response is older than 30s, a "Stale record" banner shows its age
   ├─ If offline, a banner states only cached records are verifiable
   └─ Camera readiness is reported before the tournament, not at the gate
```

The service worker's cache policy is deliberately narrow — see `src/sw.js`. Cached: `GET /api/verify/:did`, `GET /api/athletes`, `GET /api/schools`. **Never cached:** registration, revocation, the revoked-athlete list, the activity log and dashboard statistics. A stale revocation list is more dangerous than no list.

**What the full field flow will look like (P1 increments, not built):**

```text
"Pre-flight" (when signal exists): prefetch the roster for the fixture
   → signed, time-boxed roster bundle cached in IndexedDB
   ↓
At the gate, scan the team card QR (getUserMedia)
   ├─ Verify the VC/JWT signature locally (no network)
   ├─ Verify the roster bundle signature + that the DID is on it
   ├─ Check revocation epoch against the last-synced revocation list
   └─ Show: Eligible / Ineligible / Revoked / NOT-ON-ROSTER / STALE     < 300 ms
   ↓
1:1 face check (optional, high-stakes fixtures only)
   ├─ Template cached offline for rostered athletes
   └─ Green / Amber (needs second official) / Red (detain & escalate)
   ↓
If offline: log the verification, sign with the device key,
queue in IndexedDB → syncs on reconnect → chain-anchored
```

**Four design rules learned from real tournament failures, for the increments ahead:**

1. **A stale roster must be visibly stale.** Never show a green "Eligible" badge from a 3-day-old cache without a timestamp and a colour change. A silent stale pass is worse than no check. *(Implemented for single-record verification.)*
2. **Revocation must win ties.** If the local revocation list is older than the fixture and the DID has a pending revocation, show Amber. The cheater's most likely move is to be revoked *after* an official's last sync.
3. **Offline actions are signed, not trusted.** The official's device key signs the offline verification, so the server can prove who verified whom and when, without trusting the client's clock. *(Not implemented — no device keys yet.)*
4. **Never fail closed on infrastructure and open on identity.** If the network is down, you may proceed on the last signed record. If the *signature* fails, you stop. That distinction is the difference between a good system and a dangerous one.

### 6.3 Adjudication (web console, the flow that protects innocent children)

The 1:N duplicate check is an accusation. It gets a proper case file:

- Both photographic evidences side by side (the two enrolment photos — **this is exactly why we must keep the enrolment image for a bounded period, if consent allows**; see the tension in §4.4);
- Match score, model version, threshold version, policy version;
- Both documents, both registrars, both guardians, both schools;
- Decision, decider, rationale, appeal route, and notification to both guardians;
- **Time limit** — a case open beyond N days auto-escalates, so a child is never left in limbo.

**Notify the accused.** The audit's risk R9 is real: a false duplicate match that silently excludes a child from sport is the worst possible outcome for this product's reputation — worse than missing a cheater. Institutional-grade here means *procedural fairness*, not just detection.

### 6.4 Continuous assurance (after issuance)

Fraud does not stop at enrolment.

- **Seasonal re-enrolment.** Faces change; so do documents. Re-baseline each season with a lighter flow (face + liveness, document only on change).
- **Birthday-boundary re-checks.** Recompute eligibility and flag athletes crossing age-band boundaries — this is where an age cheat pays off.
- **Cohort anomaly pass.** Nightly: for each enrolled athlete, 1:N against the whole population at a stricter threshold, surfacing just the top-k. This is how one corrupted enrolment is found by its neighbours.
- **Registrar behaviour analytics.** Approval rate vs. peer median, time-of-day clustering, enrolment-burst detection before fixtures.
- **Document-number collision watch.** Same certificate number appearing under two DIDs → automatic freeze of both.

---

## 7. Delivery plan

The maturity audit's remediation plan (executive summary §6) is a **prerequisite**, not a parallel track. Instituting biometric identity flows on top of the current API would multiply the exposure: today's unauthenticated endpoints plus an institutional face-matching service is worse than either alone.

### 7.1 Sequencing

| Phase | Work | Dependency | Outcome |
| --- | --- | --- | --- |
| **P0** | Weeks 1–8 of the existing remediation plan (auth, IPFS removal, privacy notice, rate limits, on-chain binding, liveness *or* an honest disclosure of its absence) | — | **Platform becomes safe to expose.** Non-negotiable. |
| **P1** | PWA delivery: installable shell (**done**, §7.3) → QR scan, roster pre-fetch, signed offline queue, device-attested official identity | P0 auth | Field operations work at a real tournament |
| **P2** | Enrolment assurance: document Layer 2 checks, guardian binding, dual control, tamper-evident chain, risk engine | P0 | Catches archetypes 3–7 **without any vendor** |
| **P3** | Native enrolment app: certified PAD, guided document capture, on-device template extraction | P2 | Catches archetypes 1–2 |
| **P4** | DHA/ZIMRA integration per §4.2 outcome | **Business development** | Age verification becomes a *claim about the State's record*, not a claim about a photo |
| **P5** | Hardware forensics at high-volume sites (UV/IR readers) | Volume justifies it | Physical-forgery resistance at scale |

**Reordering note:** P2 contains the highest assurance-per-engineering-day in this entire document — DOB consistency, certificate-number uniqueness and dual control together defeat five of the seven archetypes with no vendor contract and no new hardware. **Do not let P3 (the exciting part) start before P2.** Most teams do, and end up with an expensive face SDK wrapped around a self-declared date of birth.

### 7.2 Indicative effort and cost

Engineering effort is in developer-weeks. Cash figures are **recurring run-rate orders of magnitude**, not quotes — they exist so the board can test the plan against a business case. Vendor lines require formal quotation and must be re-baselined when P3 begins.

| Phase | Effort | Recurring cost driver | Order of magnitude |
| --- | --- | --- | --- |
| **P1 — PWA** | 3–4 wks (shell built; remainder is QR scan, roster cache, offline queue) | Static hosting, CDN | **Negligible** — low tens of dollars/month |
| **P2 — Assurance core** | 5–6 wks | Internal hosting; KMS; encrypted template store; adjudication labour | **Low hundreds** of dollars/month infra, **plus adjudicator time** — the dominant cost, and exactly why §5.4 matters |
| **P3 — Native app** | 6–8 wks (iOS + Android) | **Per-device SDK licence** — the big line item | **Per-officer, per-year** licensing: scales with enrolment staff, not with athletes |
| **P4 — DHA integration** | 3–4 wks eng + **contract negotiation, unbounded** | Per-lookup fee, if any | **Unpriced until agreed with DHA** — treat as commercial risk, not a line item |
| **P5 — Hardware** | 2 wks + procurement | Document readers | **Per enrolment site**, capital |

**Schedule, in weeks from an approved start:**

| Weeks | Milestone | Gate it unlocks |
| --- | --- | --- |
| 1–8 | P0 remediation | Safe to expose publicly |
| 5–8 (overlap) | P1 PWA increments | Field verification at a real tournament |
| 9–14 | P2 assurance core | Closed institutional pilot **without a face vendor** |
| 15–22 | P3 native enrolment app | Enrolment of real children with liveness |
| From week 1, in parallel | DPIA, DPO appointment, DHA engagement | Procurement eligibility |

**Total to institutional readiness: ~22 focused engineering weeks** — plus a DHA outcome and a completed DPIA, the two items on the critical path that engineering cannot compress. Any plan that quotes a shorter date is assuming both land favourably.

### 7.3 What the PWA build looks like (built)

The installable shell is in place, on Vite with `vite-plugin-pwa`:

- `vite-plugin-pwa` (`injectManifest` strategy) compiling `src/sw.js` with Workbox 7;
- Web app manifest — `public/manifest.webmanifest` — with name, theme, `display: standalone`, install shortcuts for Verify and Fraud Alerts, and a full icon set (192, 512, maskable, Apple touch, SVG), generated from the brand SVG rather than CRA's default React logo;
- Precache of the hashed app shell, plus a navigation route that serves the shell offline for deep links;
- **NetworkFirst for the three cacheable API reads**, with an explicit 24-hour expiry, so verification survives a dead signal;
- Registration in `src/pwa.js` (`injectRegister: null`), with an hourly update check so advisories propagate;
- An "Install" prompt and an offline indicator in the navbar; a camera-permission check on the verify page;
- Build output at `frontend/build`, matching the existing `vercel.json` contract.

**Deliberately not done:** no liveness, no face matching, and no enrolment in the offline path. Caching an enrolment flow would invite exactly the "browser-tab institutional flow" this document argues against. **The PWA verifies; the native app enrols.**

**Deliberately not claimed:** a signed offline queue, QR decoding, and roster pre-fetch. The verify page accepts a typed or pasted DID and caches responses; it does not yet read a QR code from a camera.

---

## 8. Legal, ethical and procurement requirements

Institutional adoption fails on paperwork faster than on code. These are prerequisites, all of them currently absent (audit C4).

| Requirement | Why | Where it lands |
| --- | --- | --- |
| **DPIA** (Data Protection Impact Assessment) | Mandatory for special-category data on minors; the gate for any ministry deal | Must be commissioned **now** (executive summary §7.4) |
| **Named DPO / responsible officer** | Accountability requirement; partners ask for a name, not a role | Before first institutional pilot |
| **Record of Processing Activities (ROPA)** | Regulator-facing; must list biometrics, documents, retention | With the DPIA |
| **Biometric-specific lawful basis** | Consent for minors requires guardian authorisation; must be purpose-scoped and revocable | Per §5.2 |
| **Retention & erasure workflow, tested** | Erasure on IPFS is impossible today — this must be re-architected *first* | P0 / P2 |
| **Algorithmic fairness assessment** | The 1:N model differs across demographics; a bias we cannot see is a discrimination claim we cannot answer | Before public launch, per vendor cohort |
| **Data subject access & appeal path** | Children and guardians have rights to know and to contest a decision | §6.3 |
| **Vendor DPA + sub-processor list** | Any face/document vendor is a processor of children's biometrics | At contract |
| **Certification target** | State it early so the architecture serves it | ISO/IEC 30107-3 (PAD), ISO/IEC 19794 (biometric data formats), ISO 27001 (management) |

> **One hard ethical line to state to the board:** a false positive in this system is not a nuisance — it is a child excluded from sport and, potentially, publicly labelled a cheat. Every detection improvement must be evaluated together with its false-positive cost. The system should be tuned to *escalate to humans*, not to *decide*.

---

## 9. The honest summary for the board

1. **A PWA is the right delivery channel for field verification and the public site** — and it is genuinely valuable: cached, staleness-marked verification alone retires the audit's worst operational risk (R6, "fails at the moment it is needed most"). The installable shell is built and shipped from this repository.
2. **A PWA cannot perform institutional-grade enrolment.** No iOS liveness, no NFC, no UV/IR. Presenting it as such would be a second instance of the false-claims problem the audit already flags as Critical.
3. **The single biggest fraud gap today is not the face check — it is the self-declared date of birth.** The birth certificate is uploaded and never read. Fixing that is cheap, needs no vendor, and defeats most attacks.
4. **The face check does not exist at the gate at all.** Verification today is a database lookup returning an eligibility flag; no comparison between the person and the credential happens.
5. **The highest-ROI work is the assurance core (P2), not the face SDK (P3).** DOB consistency, certificate-number uniqueness, guardian binding, dual control and a chained audit log defeat five of seven archetypes for the price of a few engineering weeks.
6. **The ceiling on assurance is a business-development question, not an engineering one.** Without DHA/Registrar General cooperation, we can prove a face matches a face but never that an age matches a record. Start that conversation in parallel with P0.

**Bottom line: build the PWA now — it earns its keep in the field. Build the assurance core before the face SDK. And be honest, in the privacy notice and to every partner, about which of the seven attacks are covered at which phase. Institutional buyers forgive an incomplete roadmap; they do not forgive an overstatement.**

---

*Prepared by: Engineering*
*Related: `MATURITY-AUDIT-2026-12-01.md` (findings S1–S11, R1–R12), `EXECUTIVE-SUMMARY-SHAREHOLDERS.md` (remediation plan §6)*
