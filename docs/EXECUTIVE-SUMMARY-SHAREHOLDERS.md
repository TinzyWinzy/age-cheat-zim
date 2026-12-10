# AgeTrust Zimbabwe — Executive Summary for Shareholders

**Subject:** Independent technical maturity assessment of the AgeTrust platform
**Assessment date:** 1 December 2026
**Prepared for:** Board / Shareholders
**Basis:** Full source review of the platform across backend, web, mobile and smart-contract layers, plus executed quality, security and build checks. Every claim in this summary is traceable to `docs/MATURITY-AUDIT-2026-12-01.md`.

---

## 1. The one-paragraph version

We have built a genuine, technically credible product — not a slideware prototype. The core engineering is sound and the platform runs. But it is **not yet safe to expose publicly** and **not yet ready to present to a government or federation buyer**. Our maturity score is **41 out of 100**, and the things holding us back are **controls, not code quality**: there is currently no user authentication, children's biometric data is being published permanently to a public network, and the privacy notice on the website makes claims the system does not honour. All three are fixable in a matter of weeks, and fixing them is the single highest-value use of engineering time in the next quarter.

---

## 2. What we have built — and it is substantial

| Asset | Status | Why it matters commercially |
| --- | --- | --- |
| **Clean, testable backend architecture** | ✅ Built | Six small, independently replaceable modules. We can swap a vendor (cloud storage, face-matching) without a rewrite — protecting our capital if we change supplier. |
| **Digital identity (DID) + verifiable credential issuance** | ✅ Built | The cryptographic core. A credential that can be verified offline is what separates us from a paper register. |
| **Tamper-resistant "soulbound" athlete credential on-chain** | ✅ Built (contract) | A credential that cannot be sold or transferred. This is our defensible architecture. |
| **Biometric duplicate detection** | ✅ Built | Directly addresses age cheating: one face, one identity. |
| **Web portal: registration, verification, dashboard, fraud alerts, audit view** | ✅ Built | The complete operational story for a school or tournament organiser. |
| **Quality of the codebase** | ✅ Verified | 40 automated tests passing; 96% coverage of core business rules; zero lint errors; web build succeeds. |
| **Mobile verification app** | ⚠️ Early draft | Design exists but the app cannot currently be built (missing project configuration). Needs ~2 weeks. |

**This is a real platform.** The investment to date has produced a working system with a defensible technical core — that is a genuine milestone.

---

## 3. What the audit found — the honest view

We scored eight categories. Three are strong or acceptable; five require work before we can scale or sell to institutions.

| Category | Score /100 | Reading |
| --- | ---: | --- |
| Architecture & code design | **67** | Genuinely good — a real asset |
| Test coverage & quality | **52** | Excellent on easy things, **none on the risky things** |
| Delivery pipeline (CI/CD) | **52** | The shape is right; the guarantees are missing |
| **Reliability & operability** | **38** | Will fail at the worst possible moment (see below) |
| Documentation & knowledge transfer | **36** | Too dependent on individuals |
| **Security engineering** | **29** | **Blocking** |
| **Data protection & privacy compliance** | **29** | **Blocking** |
| Dependency & build hygiene | **29** | 18 critical/high known vulnerabilities in live code |
| **Overall maturity** | **41 / 100** | **Level 2 of 5 — "Initial → Repeatable"** |

---

## 4. The five things the board needs to know

### 4.1 Anyone on the internet can issue or cancel a child's identity credential *(Critical)*

There is **no login and no access control** on the live API. Without any account, a stranger can register a fictitious athlete, obtain a valid signed credential for them — or **revoke a real athlete's credential**, which is the precise manipulation the platform exists to prevent, running in reverse. It also means every registered child's name, date of birth, school and sport can be downloaded by anyone.

*Fix: 3–4 engineering days. This is the top priority.*

### 4.2 Children's faces and birth certificates have been published to a public, permanent network *(Critical)*

Raw selfie images and birth certificates are stored on the **public IPFS network**. That storage is global, unauthenticated and **effectively impossible to delete**. This is not a technical nicety — it is a legal exposure under Zimbabwe's Data Protection Act [Chapter 10:27] and a hard blocker to any institutional partnership. Separately, each athlete's private digital key is stored in our database **in plain text**.

*Fix: 1–2 engineering days to stop the bleeding on new records; a defined clean-up plan for existing data.*

### 4.3 Our public privacy notice makes claims that are not true *(Critical)*

The website promises "strong encryption", that "no raw images are stored" and that documents are "encrypted". **None of that is currently implemented.** A parent must accept this notice to register their child. For a company whose product *is* trust, a demonstrably false privacy statement is our most dangerous asset — and it is also the cheapest to fix.

*Fix: 1 day to make it accurate. Then keep it true.*

### 4.4 The platform will fail at the moment it is needed most *(High)*

Verification is capped at **100 requests per minute** and registration at **10 per minute** — on a free hosting tier that goes cold after inactivity. A tournament with 50 officials scanning in a short window will hit the limit and get errors. In addition, biometric enrolment silently records **nothing on-chain** today, because of a wiring defect — so our headline "blockchain-verified" claim is currently unsupported in operation, while our interface presents it as fact.

*Fix: ~2 engineering days for the rate limiting and the on-chain binding.*

### 4.5 There is no test of the one path that can lose us the company

Our automated tests are genuinely excellent — 96% coverage — but they test the *arithmetic*, not the *process*. **There is not a single test that registers an athlete end-to-end.** The riskiest 20% of the system (face matching, document handling, credential issuance, minting) is completely untested, and our face-matching has **no liveness detection** — a photograph of a different child will pass as that child.

*Fix: 2 days for end-to-end tests; 3–5 days to add liveness and properly calibrate the duplicate threshold.*

---

## 5. What this means commercially

| Question | Answer |
| --- | --- |
| Can we demo the platform to a prospective partner? | **Yes** — today. The product story is strong. |
| Can we run a **closed pilot**? | **Yes** — with no public exposure, controlled data, and the liveness limitation disclosed in writing. |
| Can we let real children register on the live internet today? | **No.** Two Critical legal/safety issues must close first. |
| Can we sign a ministry or federation? | **Not yet.** They will require a data-protection impact assessment, access controls, and a deletion capability — none of which exist today. |
| How far are we from institutional readiness? | **Estimated 4–6 focused engineering weeks**, plus a formal privacy impact assessment. |
| What is the technical risk? | **Low and well-understood.** No architectural rewrite is needed. Every blocker is a bounded, targeted fix on a foundation that is genuinely sound. |

---

## 6. Recommended plan

**The next four weeks retire every Critical risk, and they cost no new infrastructure.**

| Sprint | Work | Outcome |
| --- | --- | --- |
| **Weeks 1–2** | Remove private-key storage; move identity documents off public IPFS into encrypted private storage; correct the privacy notice; delete the false claims | **Critical #2 and #3 closed.** We can speak honestly to partners and regulators. |
| **Weeks 3–4** | Authentication and role separation (school official / tournament organiser / administrator); harden the file-upload path; upgrade the vulnerable libraries | **Critical #1 closed.** The platform becomes safe to expose. |
| **Weeks 5–6** | Fix on-chain credential anchoring and surface failures to users; tiered rate limits with a tournament allowlist; repair the broken build pipeline | **High #4 closed.** "Blockchain-verified" becomes true, and the platform survives a real tournament. |
| **Weeks 7–8** | End-to-end registration and verification tests; add liveness detection and calibrate the duplicate threshold; complete the mobile app build | **High #5 closed.** The product does what it promises. |
| **In parallel** | Data Protection Impact Assessment, retention schedule, deletion workflow, named responsible officer | **Unlocks institutional procurement.** |

### 6.1 Delivery path after remediation

The board may ask whether the platform can simply be an installable phone app (a "PWA"). The detailed answer is in `docs/PWA-AND-INSTITUTIONAL-FRAUD-ARCHITECTURE.md`; the conclusion is:

| Question | Answer |
| --- | --- |
| Can the website become an installable PWA? | **Yes, and we have built the installable shell.** It is the right channel for field officials and the public. |
| Does that make it institutional-grade? | **No.** Enrolment needs liveness detection, document-chip reading and document forensics, none of which a browser can do — **on iOS, liveness is not possible at all**. |
| What is the biggest fraud gap today? | **Not the face check — the date of birth is self-declared.** The birth certificate is uploaded and never read. |
| Cheapest high-value fraud work? | Document/date consistency, certificate-number uniqueness, guardian binding, dual control on issuance, and a tamper-evident audit log — **no vendor, no new hardware.** |
| What limits us permanently? | **Cooperation from the Registrar General (DHA).** Without it we can prove a face matches a face, but never that an age matches a State record. |

**Recommendation:** approve the PWA for field verification, but do not present any browser-based enrolment flow as verified identity. Sequence: remediation (above) → PWA and the assurance core → a native enrolment app with a certified liveness SDK → Registrar General integration. |

---

## 7. What we are asking the board to endorse

1. **Approve a public-exposure freeze** on registration until Sprint 1–2 is complete. Closed, supervised demos continue.
2. **Approve the privacy notice correction immediately** — this requires no engineering and removes an active legal exposure.
3. **Endorse the 8-week remediation plan** above as the engineering priority for the quarter, ahead of new features. Every week of feature work done before the Critical items close increases exposure faster than it increases value.
4. **Commission a Data Protection Impact Assessment** in parallel — it is a prerequisite for any government or federation deal and cannot be compressed at the point of sale.
5. **Adopt quarterly maturity audits.** Our score of 41 is a starting baseline, not a verdict. A repeat audit after the plan completes should reasonably land in the 60s — the level at which institutional partners can say yes.

---

## 8. Closing assessment

The engineering team has built something real: a clean, well-structured platform with the right cryptographic and architectural instincts, and a tested core. What is missing is not **capability** but **discipline at the edges** — who may act, what we store, what we promise, and whether it holds up under load.

That is the best possible position to be in. The foundation does not need replacing. The cost of the gap is **weeks, not quarters**, and the value of closing it is the difference between a promising demonstration and a platform a ministry can adopt.

**Bottom line: strong foundation, unproven safeguards. Fix the five items above, and we have an investable, sellable platform.**

---

*Prepared by: Engineering*
*Full technical findings, evidence, risk register and reproduction commands: `docs/MATURITY-AUDIT-2026-12-01.md`*
