# Demo runbook for Saturday 12 December 2026

Live site to demonstrate from.
https://age-cheat-zim.vercel.app

Audience was confirmed as your business partner and the demo slot is 30 minutes plus questions, so the run tells one story in lifecycle order and ends on honest limits. The partner sees one child move through every desk and gets the same answer everywhere, which is the mechanism that matters because age fraud today works by numbers living in paper files that nobody can cross check.

## Verified state on Friday 11 December 2026

Live health returned status ok with database ok and face handling client side, and blockchain reported as not configured. That last point must be said out loud in the close because credentials are issued and hash chained in the database today, but they are not anchored to a chain in the live deployment yet.

All seven original demo logins worked live on Friday night and an eighth spectator login was added the same night, so eight roles can be shown. Password for every demo account is demo123.

| Role | Email | First screen to open |
|---|---|---|
| Spectator | spectator@agetrust.zw | Public eligibility with a DID and no login needed |
| Registrar | registrar@agetrust.zw | Dashboard snapshot and Register athlete |
| Field operator | official@agetrust.zw | Verify athlete and Roster prefetch |
| Athlete | athlete@agetrust.zw | My credential card with QR |
| Guardian | guardian@agetrust.zw | Child card and Notifications |
| Adjudicator | adjudicator@agetrust.zw | Case list and the open case for Rudo |
| Admin | admin@agetrust.zw | Federation overview and Fraud alerts |
| DHA officer | dha@agetrust.zw | Registry API docs and Anchor audit |

## Demo records created through the real API on Friday night

These records are labelled DEMO in the name field on purpose so the partner never mistakes test data for a real child, and that labelling is also the reason the story stays honest under questioning.

| Athlete | Date of birth | School |Sport | DID |
|---|---|---|---|---|
| Tadiwa Moyo DEMO | 2012-03-14 | Mbare High School | Soccer | did:ethr:0xBfEB20b4e12E5b5D4952c18b180A0Ca5849A69cB |
| Rudo Chengeto DEMO | 2011-06-02 | Prince Edward School | Athletics | did:ethr:0x4004ab490A96c5E987E1B708911A743FE7A5c447 |
| Partner Demo Athlete | 2013-05-20 | Mbare High School | Soccer | did:ethr:0x97bd181887C1C01933DdcAA76aC76992Ea449315 |
| Rutendo Chengeto DEMO | 2013-09-03 | Mbare High School | Soccer | did:ethr:0xECB40756fD3b36bEf8C2c82aF6bfab888B81b8f8 |

Team passport /team/2 is the Mbare U14 DEMO squad created in Friday night rehearsal with Rutendo enrolled and a duplicate face correctly rejected for the second row, which makes a clean fraud detection beat if the partner asks. Blockchain RPC and signer alternatives are ranked in docs/BLOCKCHAIN-DEPLOYMENT.md, with Polygon Amoy testnet as the recommended demo path.

Public eligibility for Tadiwa returned Eligible with status Active and age band U-15 on Friday night with no login, which proves the privacy claim live because the public answer carries a verdict and an age band and never a name or a date of birth.

A guardian link from guardian@agetrust.zw to Tadiwa and an open adjudication case for Rudo are created through the API during Friday night preparation and verified before the presentation, and the runbook steps below assume both exist. If either creation fails, say so in the room and show the empty state instead of pretending.

## Files ready on this laptop

Folder C:\Users\USER\Desktop\AgeTrust-Demo holds demo-birth-certificate.pdf and demo-selfie-face.jpg. The PDF is a clearly labelled fictional fixture and the photo exists only so the browser can extract a face embedding during a live registration, because the raw photo never leaves the device and only the embedding travels.

## Run order and timing

Minutes 0 to 3 cover the visitor view with no login. Open the landing page and tell the one sentence story that a child age should never be a matter of opinion. Paste the Tadiwa DID into Check a team card on any dashboard or open the public eligibility route directly, then point at what is absent as much as what is present, since no personal data in the public answer is the privacy mechanism made visible.

Minutes 3 to 10 cover the registrar. Log in as registrar@agetrust.zw and show the snapshot with athlete and school counts. Open Register athlete and complete a live registration with a fresh name such as Partner Demo Athlete, date of birth 2013-05-20, any school, Soccer, the demo PDF, the demo selfie and the consent tick, because a credential being born in front of the partner is stronger than slides. If face extraction fails, fall back to the pre-registered Tadiwa record and say the file on the day did not pass face detection, which is a true and acceptable failure to narrate.

Minutes 10 to 15 cover the field operator. Log in as official@agetrust.zw, open Camera check first because a gate device that cannot see cannot verify, then Verify athlete. Use the Scan team card QR button with the laptop camera pointed at a phone showing the Tadiwa team card QR, because the scanner accepts the card URL, a bare DID and a credential JWT. Attest the Eligible verdict on screen, then run the birth certificate tamper check twice, first with demo-birth-certificate.pdf for a MATCH and then with demo-birth-certificate-TAMPERED.pdf for a MISMATCH, and finish with Roster prefetch and Offline queue. Explain that a red verdict is a stop and escalates to adjudication, since the screen carrying that rule is what keeps a gate decision from becoming a shouting match.

Minutes 15 to 18 cover the athlete. Log in as athlete@agetrust.zw and show the credential card with live status and QR. The DID link for this demo login was recorded Friday night and the linking operation now exists as an administrator API with an audit entry, so if the partner asks who links an athlete login the answer is an administrator action recorded in the log.

Minutes 18 to 21 cover the guardian. Log in as guardian@agetrust.zw and show the child card, then Notifications and the appeal form. Submit one appeal live with reason incorrect-match and a short evidence note, because appeals now persist through migration 0008 to the appeals table and the adjudicator can read the same record later in the demo.

Minutes 21 to 24 cover the registrar freeze and the adjudicator. As registrar open the freeze route for Rudo if time allows, then log in as adjudicator@agetrust.zw, open the case list and the High signal case for Rudo, and decide it live with a written rationale such as evidence reviewed and documents match, choosing issue-a unless the partner asks what a harsher outcome would do. A revoke outcome only queues a request because enforcement needs a second admin approver, and that dual control is worth saying slowly.

Minutes 24 to 27 cover the admin. Log in as admin@agetrust.zw and show the federation overview, Fraud alerts, Blockchain logs for a DID, Schools and Registrars. The log screen matters because it is a hash chained audit trail, which is the mechanism that makes quiet edits detectable rather than merely discouraged.

Minutes 27 to 30 cover the DHA officer and the close. Log in as dha@agetrust.zw and show Registry API docs and Anchor audit, stressing that the registry holds hashes and proofs and never personal data. Close on limits in this order, because a partner who hears limits from you trusts the strengths more.

## Limits to state plainly

Blockchain anchoring is not configured on the live deployment, so say credentials are verifiable and audit chained today and chain anchoring is the next infrastructure step, since claiming a live chain would be false.

There is no liveness detection yet, so a photo of a photo remains a known enrolment weakness that a supervised pilot must disclose in writing.

Duplicate detection now runs on L2 normalised embeddings with a 0.6 threshold in the face-api matching convention, replacing the raw distance threshold of 10.0 that Friday seeding exposed when two synthetic embeddings at raw distance 9.118 were falsely rejected. That anecdote is useful with a partner because it shows the team found a calibration defect through testing and fixed the mathematics, since raw distance grew with vector magnitude rather than identity.

There is no DPIA, retention schedule or completed erasure of stored documents yet, so the honest readiness line is closed supervised pilot yes and production handling of minors data not yet, which matches the December audit score of 55.7 out of 100 up from 41.4.

Appeals persist and athlete account linking is an administrator API operation with an audit entry, both delivered Friday night. The remaining named gaps are blockchain anchoring credentials, liveness on the file upload enrolment path, and the legal paperwork set.

## Login rate limit warning

The backend allows 10 failed authentication attempts per 15 minutes per network address and locks an account after 5 failed passwords. Successful logins no longer consume the budget after the Friday night fix, so role switching in the demo is unthrottled while brute force attempts still are. Passwords for every demo account are demo123 and wrong password retries are the only way to trip a limit tomorrow.

## Fallbacks

If the verify screen looks like the old version with no scan button, the browser service worker is serving the previous precache. Unregister the service worker and clear site data for the domain once, then reload, because the deployed bundle verified on Friday night already contains the scanner and tamper panel.

If venue WiFi fails completely, start the local stack on this same laptop because backend/.env already points at the live database and the same DIDs will resolve. Run npm start inside backend for the API on port 3001 and npm run dev inside frontend for the app on port 3000, since the Vite proxy forwards API calls to the local backend.

If live registration fails on the day, use the Tadiwa record for every later step and narrate the failure honestly.

Do not deploy the local working tree on Saturday morning, because 163 files are uncommitted and the live site verified on Friday night is the known good target. A morning deploy adds unknown risk for zero demo value.

## Spare questions the partner may ask

On readiness, answer with the audit line, pilot yes and production for minors data not yet, because the blockers are named and closable.

On money, the next spend that unlocks procurement is liveness plus threshold calibration plus a DPIA and retention schedule, since those three items sit between a working system and a ministry gate.

On differentiation, any school or federation can print a card, but only this system chains consent, enrolment, gate checks and adjudication into one replayable record, and that chain is the product.
