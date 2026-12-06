import React from 'react';
import { Link } from 'react-router-dom';
import './landing.css';

// Illustrative card data only. The credential in the hero is a design mock,
// not a real athlete record.
const QR_CELLS = [
  1, 1, 1, 1, 1, 1, 1,
  1, 0, 0, 0, 0, 0, 1,
  1, 0, 1, 0, 1, 0, 1,
  1, 0, 0, 1, 0, 0, 1,
  1, 0, 1, 1, 1, 0, 1,
  1, 0, 0, 1, 0, 0, 1,
  1, 1, 1, 1, 1, 1, 1,
];

const TICKER_HASHES = ['9f2c…a41e', 'b7e1…0c93', 'e4d8…711f', '2a6b…9c02', 'c03f…58da', '7b9e…1f47'];

const ROLES = [
  { name: 'Athlete', color: 'var(--at-info)' },
  { name: 'Guardian', color: '#7C3AED' },
  { name: 'Field operator', color: 'var(--at-success)' },
  { name: 'Registrar', color: 'var(--at-warning)' },
  { name: 'Adjudicator', color: 'var(--at-error)' },
  { name: 'DHA officer', color: 'var(--at-neutral-600)' },
  { name: 'Admin', color: 'var(--at-info-text)' },
];

const LandingPage = () => {
  return (
    <div className="lp">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow">Age verification infrastructure · Zimbabwe</p>
            <h1 className="lp-display">
              A child&rsquo;s age should never be a matter of opinion.
            </h1>
            <p className="lp-lede">
              AgeTrust gives every young athlete one provable identity: a credential issued by
              their school, checked at the gate in seconds, and written into an audit trail that
              cannot be quietly edited.
            </p>
            <div className="lp-actions">
              <Link to="/login" className="lp-btn lp-btn-primary">Sign in to AgeTrust</Link>
              <a href="#how-it-works" className="lp-btn lp-btn-ghost">How verification works</a>
            </div>
            <p className="lp-hero-note">
              Works on the phones people actually carry. Installs as an app. Keeps working when the
              network does not.
            </p>
          </div>

          {/* The credential card */}
          <div className="lp-card-wrap">
            <figure className="lp-card" aria-label="Illustration of an AgeTrust team card">
              <div className="lp-card-head">
                <span className="lp-card-mark" aria-hidden="true">A</span>
                <div>
                  <p className="lp-card-org">AgeTrust Zimbabwe</p>
                  <p className="lp-card-kind">Team card · Verifiable credential</p>
                </div>
              </div>

              <div className="lp-card-body">
                <div className="lp-card-photo" aria-hidden="true">TM</div>
                <div className="lp-card-fields">
                  <p className="lp-card-name">Tadiwa Moyo</p>
                  <dl>
                    <div><dt>Born</dt><dd>14 Mar 2012</dd></div>
                    <div><dt>Category</dt><dd>U14 · Soccer</dd></div>
                    <div><dt>Holder DID</dt><dd className="lp-mono">did:ethr:0x7f3a…c41e</dd></div>
                  </dl>
                </div>
                <div className="lp-qr" aria-hidden="true">
                  {QR_CELLS.map((cell, i) => (
                    <span key={i} className={cell ? 'on' : ''} />
                  ))}
                </div>
              </div>

              <div className="lp-card-foot">
                <span className="lp-serial lp-mono">AT-ZW · 0417 · 2012</span>
                <span className="lp-verdict">Eligible</span>
              </div>

              <span className="lp-stamp" aria-hidden="true">
                <span className="lp-stamp-inner">
                  Verified
                  <small>Athlete credential</small>
                </span>
              </span>
            </figure>
            <p className="lp-card-caption lp-mono">Fig. 1 · What the gate sees</p>
          </div>
        </div>
      </section>

      {/* ── Hash ticker ─────────────────────────────────────── */}
      <div className="lp-ticker" aria-hidden="true">
        <div className="lp-ticker-track">
          {[0, 1].map((pass) => (
            <span className="lp-ticker-run" key={pass}>
              <span className="lp-ticker-label">vc_logs · hash chained</span>
              {TICKER_HASHES.map((h) => (
                <span className="lp-ticker-hash" key={h + pass}>{h}</span>
              ))}
              <span className="lp-ticker-label">Merkle anchored</span>
              {TICKER_HASHES.map((h) => (
                <span className="lp-ticker-hash" key={h + 'b' + pass}>{h}</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ── Problem ─────────────────────────────────────────── */}
      <section className="lp-section lp-problem">
        <p className="lp-eyebrow lp-eyebrow-dark">§ 01 · The problem</p>
        <div className="lp-problem-grid">
          <h2 className="lp-h2">
            Age cheating is not a paperwork problem. It is a trust problem.
          </h2>
          <div className="lp-problem-body">
            <p>
              A birth certificate can be argued. A face can be borrowed. A team sheet can be
              edited after everyone has signed it. When a result is challenged, the burden falls
              on the child to prove who they already are, and on an official to believe them.
            </p>
            <ol className="lp-rules">
              <li>
                <strong>Ages are asserted, not proven.</strong> Eligibility usually rests on a
                document someone typed, not on an identity anyone checked.
              </li>
              <li>
                <strong>Records live in silos.</strong> Schools, federations and registries each
                keep their own copy, so the same child can be three different people in three
                different ledgers.
              </li>
              <li>
                <strong>Appeals arrive without evidence.</strong> Adjudicators decide on
                screenshots and suspicion instead of a replayable record.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────── */}
      <section className="lp-section lp-how" id="how-it-works">
        <p className="lp-eyebrow lp-eyebrow-dark">§ 02 · The mechanism</p>
        <h2 className="lp-h2 lp-h2-wide">One identity. Three moves.</h2>
        <ol className="lp-steps">
          <li>
            <span className="lp-step-no lp-mono">01 · Enrol once</span>
            <h3>A registrar issues a credential.</h3>
            <p>
              The school checks the birth certificate against the athlete in front of them. The
              face is reduced to an embedding inside the browser, never uploaded as a photo, and
              the issuer signs a verifiable credential bound to the athlete&rsquo;s own
              decentralised identifier.
            </p>
          </li>
          <li>
            <span className="lp-step-no lp-mono">02 · Check anywhere</span>
            <h3>A field operator scans the card.</h3>
            <p>
              Eligibility resolves in seconds at the gate, from a QR code, a DID or a name
              search. Rosters are prefetched before the tournament, so the check still answers
              when the venue has no signal.
            </p>
          </li>
          <li>
            <span className="lp-step-no lp-mono">03 · Audit always</span>
            <h3>Every event is chained.</h3>
            <p>
              Registration, verification and revocation each append a hash-linked entry to the
              audit log, anchored in Merkle batches. Revoking an athlete takes two officials, not
              one, and nothing is deleted, only superseded and marked.
            </p>
          </li>
        </ol>
      </section>

      {/* ── Trust stack ─────────────────────────────────────── */}
      <section className="lp-section lp-stack">
        <p className="lp-eyebrow lp-eyebrow-dark">§ 03 · What it is built on</p>
        <div className="lp-stack-grid">
          <article>
            <h3>Decentralised identity</h3>
            <p>
              Each athlete holds a <code>did:ethr</code> identifier. It is theirs, it survives
              transfers between schools, and nobody has to be the single keeper of it.
            </p>
          </article>
          <article>
            <h3>Verifiable credentials</h3>
            <p>
              The issuer signs the claim, so a verifier can prove who said it, when, and whether
              it has since been revoked, without asking the issuer to be online.
            </p>
          </article>
          <article>
            <h3>One face, one identity</h3>
            <p>
              A new enrolment is compared against every existing biometric commitment. The same
              face registering twice under two names is the fraud this system exists to catch.
            </p>
          </article>
          <article>
            <h3>Tamper-evident log</h3>
            <p>
              The <code>vc_logs</code> chain carries hashes, never personal data. Edit one entry
              and every later entry stops matching.
            </p>
          </article>
        </div>
      </section>

      {/* ── Offline ─────────────────────────────────────────── */}
      <section className="lp-offline">
        <div className="lp-offline-inner">
          <div className="lp-offline-copy">
            <p className="lp-eyebrow">§ 04 · The field</p>
            <h2 className="lp-h2 lp-h2-light">The signal dies at the pitch. The check does not.</h2>
            <p className="lp-offline-lede">
              AgeTrust is built for the conditions of an actual match day: a shared Android
              phone, a weak tower, a queue at the gate.
            </p>
            <ul className="lp-offline-list">
              <li><strong>Installable app.</strong> Runs full screen from the home screen, no app store.</li>
              <li><strong>Roster prefetch.</strong> Load the squad list while there is still signal.</li>
              <li><strong>Offline queue.</strong> Checks made without network are recorded and synced on reconnect.</li>
              <li><strong>Honest cache.</strong> Offline answers are marked as cached, with the time they were last loaded.</li>
            </ul>
          </div>
          <div className="lp-offline-panel" aria-hidden="true">
            <div className="lp-offline-row"><span className="lp-dot lp-dot-amber" />Offline · cached roster · 14:02</div>
            <div className="lp-offline-row"><span className="lp-dot lp-dot-green" />T. Moyo · U14 · Eligible</div>
            <div className="lp-offline-row"><span className="lp-dot lp-dot-green" />K. Ncube · U14 · Eligible</div>
            <div className="lp-offline-row"><span className="lp-dot lp-dot-red" />R. Chikafu · U14 · Revoked</div>
            <div className="lp-offline-row"><span className="lp-dot lp-dot-amber" />3 checks queued for sync</div>
          </div>
        </div>
      </section>

      {/* ── Audiences ───────────────────────────────────────── */}
      <section className="lp-section lp-audiences">
        <p className="lp-eyebrow lp-eyebrow-dark">§ 05 · Who it serves</p>
        <h2 className="lp-h2">One system, a role for every hand it passes through.</h2>
        <ul className="lp-roles">
          {ROLES.map((role) => (
            <li key={role.name}>
              <span className="lp-role-dot" style={{ background: role.color }} aria-hidden="true" />
              {role.name}
            </li>
          ))}
        </ul>
        <p className="lp-audience-note">
          Guardians can see their child&rsquo;s status and appeal. Registrars enrol. Field
          operators check. Adjudicators decide on evidence. Registry officers audit the anchors.
          Each role sees only what its job requires.
        </p>
      </section>

      {/* ── Closing ─────────────────────────────────────────── */}
      <section className="lp-cta">
        <h2 className="lp-h2 lp-h2-light lp-cta-title">
          Fair play starts with a provable birth date.
        </h2>
        <p className="lp-cta-sub">
          If you run a school, a federation or a tournament, this is the conversation to have
          before the next season.
        </p>
        <div className="lp-actions lp-actions-center">
          <Link to="/login" className="lp-btn lp-btn-primary">Sign in</Link>
          <Link to="/privacy" className="lp-btn lp-btn-ghost-light">Privacy &amp; consent</Link>
        </div>
        <p className="lp-cta-foot lp-mono">AgeTrust Zimbabwe · Built around the registry roles that already exist</p>
      </section>
    </div>
  );
};

export default LandingPage;
