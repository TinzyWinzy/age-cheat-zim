import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOnlineStatus } from '../hooks/usePwa';
import apiFetch from '../apiClient';
import Dashboard from '../components/Dashboard';
import AthleteCredentialCard from '../components/AthleteCredentialCard';
import './role-dashboard.css';

/**
 * RoleDashboard - the workspace every signed-in user lands on.
 *
 * Each role sees the actions, data and duties that role actually has,
 * derived from the route permission matrix in AuthContext. The
 * interface is the RBAC: a role never sees a door it cannot open.
 */

const ROLE_META = {
  admin: {
    label: 'Administrator',
    desk: 'Federation control',
    color: 'var(--at-info-text)',
    summary: 'Full visibility across enrolment, verification, adjudication and the registry.',
    brief: [
      'Owns the operational picture: registrations, verifications, revocations.',
      'Reviews fraud alerts and the tamper-evident log.',
      'Manages schools, registrars and registry anchors.',
    ],
  },
  registrar: {
    label: 'Registrar',
    desk: 'Enrolment desk',
    color: 'var(--at-warning)',
    summary: 'Issues credentials to athletes and freezes decisive signals at the desk.',
    brief: [
      'Checks the birth certificate against the athlete in front of you before enrolling.',
      'The face is reduced to an embedding in the browser, never uploaded as a photo.',
      'A frozen signal goes to adjudication; the registrar can raise, not decide.',
    ],
  },
  field_operator: {
    label: 'Field operator',
    desk: 'Gate and pitch',
    color: 'var(--at-success)',
    summary: 'Checks eligibility at the gate, from the roster already on this device.',
    brief: [
      'Prefetch the squad roster before the tournament while there is still signal.',
      'Offline checks are queued and synced on reconnect, never lost.',
      'A red verdict is a stop: revoked or ineligible, escalate to the adjudicator.',
    ],
  },
  adjudicator: {
    label: 'Adjudicator',
    desk: 'Evidence panel',
    color: 'var(--at-error)',
    summary: 'Decides contested cases on a replayable record, not on suspicion.',
    brief: [
      'Every case carries the evidence hash, the policy version and the tree that produced it.',
      'You see evidence first, decision second; time-boxed with auto-escalation.',
      'Dual control: a revocation needs a maker and a different checker.',
    ],
  },
  dha_officer: {
    label: 'Registry officer',
    desk: 'Department of Home Affairs',
    color: 'var(--at-neutral-600)',
    summary: 'Audits what was anchored: registry anchors, Merkle roots and API contracts.',
    brief: [
      'The registry holds hashes and proofs, never personal data.',
      'Anchors are Merkle batches over the vc_logs chain: audit them, do not edit them.',
      'Anything you query through the API is logged like everything else.',
    ],
  },
  athlete: {
    label: 'Athlete',
    desk: 'My credential',
    color: 'var(--at-info)',
    summary: 'Your team card is your identity. See what it allows and what you control.',
    brief: [
      'Your face never leaves the device during enrolment, only an embedding travels.',
      'Your credential is yours: it follows you between schools and seasons.',
      'If a decision goes against you, you can appeal with evidence.',
    ],
  },
  guardian: {
    label: 'Guardian',
    desk: 'Family',
    color: '#7C3AED',
    summary: 'You consent for a child, you see their status, and you can appeal for them.',
    brief: [
      'Consent is recorded with a policy version, and can be withdrawn.',
      'You receive notifications when a case or a decision concerns your child.',
      'Appeals are your route to contest a verdict; adjudicators decide on evidence.',
    ],
  },
  spectator: {
    label: 'Spectator',
    desk: 'Public',
    color: 'var(--at-neutral-500)',
    summary: 'Public checks only: is a card valid, and is this athlete cleared to play.',
    brief: [
      'You see eligibility, never personal documents.',
      'A check needs the DID from a team card QR, no login data is exposed.',
      'Final decisions live with the federation, not the public view.',
    ],
  },
};

const SECTIONS = {
  admin: [
    {
      title: 'Operations',
      actions: [
        { to: '/register', label: 'Register athlete', hint: 'Enrol a new credential', icon: 'bi-person-plus' },
        { to: '/verify', label: 'Verify ID', hint: 'Check a DID at the desk', icon: 'bi-search' },
        { to: '/roster', label: 'Roster', hint: 'Prefetch squads for the field', icon: 'bi-people' },
        { to: '/offline-queue', label: 'Offline queue', hint: 'Checks waiting for sync', icon: 'bi-cloud-slash' },
      ],
    },
    {
      title: 'Monitoring',
      actions: [
        { to: '/logs', label: 'Blockchain logs', hint: 'The hash-chained audit trail', icon: 'bi-journal-text' },
        { to: '/fraud-alerts', label: 'Fraud alerts', hint: 'Duplicate faces, anomalies', icon: 'bi-exclamation-triangle' },
        { to: '/cases', label: 'Adjudication cases', hint: 'Contested registrations', icon: 'bi-folder-check' },
      ],
    },
    {
      title: 'Governance',
      actions: [
        { to: '/schools', label: 'Schools', hint: 'Registry institutions', icon: 'bi-building' },
        { to: '/registrars', label: 'Registrars', hint: 'Who can enrol', icon: 'bi-person-badge' },
        { to: '/registry-docs', label: 'Registry API docs', hint: 'The DHA contract', icon: 'bi-braces' },
        { to: '/anchor-audit', label: 'Anchor audit', hint: 'Merkle roots on chain', icon: 'bi-link-45deg' },
      ],
    },
  ],
  registrar: [
    {
      title: 'Enrolment',
      actions: [
        { to: '/register', label: 'Register athlete', hint: 'Issue a credential', icon: 'bi-person-plus' },
        { to: '/register-team', label: 'Register a team', hint: 'Squad enrolment and printed game cards', icon: 'bi-people-fill' },
        { to: '/verify', label: 'Verify ID', hint: 'Confirm a card at the desk', icon: 'bi-search' },
      ],
    },
  ],
  field_operator: [
    {
      title: 'At the gate',
      actions: [
        { to: '/verify', label: 'Verify athlete', hint: 'Scan a card or DID', icon: 'bi-upc-scan' },
        { to: '/roster', label: 'Roster prefetch', hint: 'Load squads while online', icon: 'bi-people' },
        { to: '/offline-queue', label: 'Offline queue', hint: 'Queued checks to sync', icon: 'bi-cloud-slash' },
        { to: '/camera-check', label: 'Camera check', hint: 'Test the device first', icon: 'bi-camera' },
      ],
    },
  ],
  adjudicator: [
    {
      title: 'Panel',
      actions: [
        { to: '/cases', label: 'Case list', hint: 'Open contested cases', icon: 'bi-folder-check' },
        { to: '/panel-notifications', label: 'Panel notifications', hint: 'Assigned to you', icon: 'bi-bell' },
        { to: '/notifications', label: 'Notifications', hint: 'All messages', icon: 'bi-inbox' },
      ],
    },
  ],
  dha_officer: [
    {
      title: 'Registry',
      actions: [
        { to: '/registry-docs', label: 'Registry API docs', hint: 'Endpoints and contracts', icon: 'bi-braces' },
        { to: '/anchor-audit', label: 'Anchor audit', hint: 'Verify Merkle roots', icon: 'bi-link-45deg' },
      ],
    },
  ],
  athlete: [
    {
      title: 'My record',
      actions: [
        { to: '/appeal', label: 'Submit an appeal', hint: 'Contest a verdict with evidence', icon: 'bi-envelope-paper' },
        { to: '/notifications', label: 'Notifications', hint: 'Decisions and updates', icon: 'bi-bell' },
        { to: '/privacy', label: 'Privacy and consent', hint: 'What is stored, what is not', icon: 'bi-shield-check' },
      ],
    },
  ],
  guardian: [
    {
      title: 'For my child',
      actions: [
        { to: '/appeal', label: 'Submit an appeal', hint: 'On behalf of your child', icon: 'bi-envelope-paper' },
        { to: '/notifications', label: 'Notifications', hint: 'Cases and decisions', icon: 'bi-bell' },
        { to: '/privacy', label: 'Privacy and consent', hint: 'Consent is recorded, and withdrawable', icon: 'bi-shield-check' },
      ],
    },
  ],
  spectator: [
    {
      title: 'Public checks',
      actions: [
        { to: '/privacy', label: 'Privacy policy', hint: 'What the public view shows', icon: 'bi-shield-check' },
      ],
    },
  ],
};

const cardHasLookup = true; // every role may open /eligibility/:did and /team-card/:did

function ActionCard({ action }) {
  return (
    <Link to={action.to} className="rd-action">
      <span className="rd-action-icon" aria-hidden="true"><i className={`bi ${action.icon}`} /></span>
      <span className="rd-action-body">
        <span className="rd-action-label">{action.label}</span>
        <span className="rd-action-hint">{action.hint}</span>
      </span>
      <span className="rd-action-arrow" aria-hidden="true">&rarr;</span>
    </Link>
  );
}

function CardLookup() {
  const [did, setDid] = useState('');
  const navigate = useNavigate();
  const clean = did.trim();
  const go = (base) => { if (clean) navigate(`${base}/${encodeURIComponent(clean)}`); };
  return (
    <section className="rd-panel" aria-labelledby="rd-lookup-title">
      <p className="rd-eyebrow">Public register</p>
      <h3 className="rd-panel-title" id="rd-lookup-title">Check a team card</h3>
      <p className="rd-panel-note">Paste the DID from a card QR code to see eligibility or the card itself.</p>
      <label className="rd-label" htmlFor="rd-did">Holder DID</label>
      <input
        id="rd-did"
        className="form-control rd-input"
        placeholder="did:ethr:0x..."
        value={did}
        onChange={(e) => setDid(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') go('/eligibility'); }}
      />
      <div className="rd-lookup-actions">
        <button type="button" className="btn btn-primary btn-sm" disabled={!clean} onClick={() => go('/eligibility')}>
          Check eligibility
        </button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={!clean} onClick={() => go('/team-card')}>
          View team card
        </button>
      </div>
    </section>
  );
}

function SessionCard() {
  const { user, logout } = useAuth();
  const meta = ROLE_META[user?.role] || {};
  return (
    <section className="rd-panel" aria-labelledby="rd-session-title">
      <p className="rd-eyebrow">Session</p>
      <h3 className="rd-panel-title" id="rd-session-title">{user?.name || 'Signed in'}</h3>
      <dl className="rd-facts">
        <div><dt>Role</dt><dd><span className="rd-role-dot" style={{ background: meta.color }} aria-hidden="true" />{meta.label || user?.role}</dd></div>
        <div><dt>Email</dt><dd className="rd-mono">{user?.email || 'not provided'}</dd></div>
        {user?.schoolId && <div><dt>School</dt><dd className="rd-mono">#{user.schoolId}</dd></div>}
      </dl>
      <button type="button" className="btn btn-secondary btn-sm mt-2" onClick={logout}>Sign out</button>
    </section>
  );
}

function RoleBrief({ meta }) {
  return (
    <section className="rd-panel rd-brief" aria-labelledby="rd-brief-title">
      <p className="rd-eyebrow">Your mandate</p>
      <h3 className="rd-panel-title" id="rd-brief-title">What this role is for</h3>
      <ul className="rd-brief-list">
        {meta.brief.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}

function RegistrarData({ athletes, schools, error }) {
  return (
    <section className="rd-panel rd-data" aria-labelledby="rd-data-title">
      <p className="rd-eyebrow">Live ledger</p>
      <h3 className="rd-panel-title" id="rd-data-title">Registry snapshot</h3>
      {error ? (
        <p className="rd-panel-note">Could not load registry data: {error}</p>
      ) : athletes === null ? (
        <p className="rd-panel-note">Loading from the registry...</p>
      ) : (
        <>
          <div className="rd-stats">
            <div><span className="rd-stat-value">{athletes.length}</span><span className="rd-stat-label">Athletes</span></div>
            <div><span className="rd-stat-value">{schools === null ? '-' : schools.length}</span><span className="rd-stat-label">Schools</span></div>
          </div>
          {athletes.length > 0 && (
            <table className="table table-sm rd-table">
              <thead><tr><th>Latest</th><th>School</th><th>Status</th></tr></thead>
              <tbody>
                {athletes.slice(-5).reverse().map((a) => (
                  <tr key={a.id}><td>{a.name}</td><td>{a.school_id ? `#${a.school_id}` : '-'}</td><td>{a.status}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}

function FieldData({ athletes, online, error }) {
  return (
    <section className="rd-panel rd-data" aria-labelledby="rd-field-title">
      <p className="rd-eyebrow">This device</p>
      <h3 className="rd-panel-title" id="rd-field-title">Field readiness</h3>
      <dl className="rd-facts">
        <div><dt>Network</dt><dd>{online ? 'Online, checks hit the server' : 'Offline, checks are queued locally'}</dd></div>
        <div><dt>Roster</dt><dd className="rd-mono">{athletes === null ? (error ? 'unavailable' : 'loading...') : `${athletes.length} athletes cached from last fetch`}</dd></div>
      </dl>
      <p className="rd-panel-note mt-2">Prefetch the roster before the tournament; every athlete on it can be checked without signal.</p>
    </section>
  );
}

function GuardianChildren() {
  const [children, setChildren] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/me/children');
        if (!res.ok) throw new Error(`registry returned ${res.status}`);
        const data = await res.json();
        if (!cancelled) setChildren(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (error) {
    return (
      <section className="rd-panel">
        <p className="rd-eyebrow">Family</p>
        <p className="rd-panel-note">Could not load linked children: {error}</p>
      </section>
    );
  }

  if (children === null) {
    return (
      <section className="rd-panel">
        <p className="rd-eyebrow">Family</p>
        <p className="rd-panel-note">Loading linked children...</p>
      </section>
    );
  }

  if (children.length === 0) {
    return (
      <section className="rd-panel">
        <p className="rd-eyebrow">Family</p>
        <h3 className="rd-panel-title">Your child's card</h3>
        <div className="rd-cred-empty">
          <span className="rd-cred-mark" aria-hidden="true">A</span>
          <p className="rd-cred-empty-line">No child is linked to this account yet.</p>
          <p className="rd-panel-note">
            Ask your school registrar or the federation to link your child to your guardian
            account. Once linked, their team card and eligibility appear here, and you can
            appeal on their behalf.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      {children.map((child) => (
        <AthleteCredentialCard
          key={child.id}
          did={child.did}
          eyebrow={`Family · ${child.relationship}`}
          title={`${child.name}'s card`}
        />
      ))}
    </>
  );
}

export default function RoleDashboard() {
  const { user } = useAuth();
  const role = user?.role || 'spectator';
  const meta = ROLE_META[role] || ROLE_META.spectator;
  const sections = SECTIONS[role] || SECTIONS.spectator;
  const online = useOnlineStatus();

  const [athletes, setAthletes] = useState(null);
  const [schools, setSchools] = useState(null);
  const [dataError, setDataError] = useState(null);

  const needsData = role === 'registrar' || role === 'field_operator';

  useEffect(() => {
    if (!needsData) return;
    let cancelled = false;
    (async () => {
      try {
        const [athRes, schRes] = await Promise.all([apiFetch('/athletes'), apiFetch('/schools')]);
        if (!athRes.ok || !schRes.ok) throw new Error(`registry returned ${athRes.status}/${schRes.status}`);
        const [athData, schData] = await Promise.all([athRes.json(), schRes.json()]);
        if (!cancelled) { setAthletes(athData); setSchools(schData); }
      } catch (err) {
        if (!cancelled) setDataError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [needsData]);

  return (
    <div className="rd">
      <header className="rd-header">
        <p className="rd-eyebrow">
          <span className="rd-role-dot" style={{ background: meta.color }} aria-hidden="true" />
          {meta.desk} · {meta.label}
        </p>
        <h1 className="rd-title">Welcome back, {String(user?.name || 'operator').split(' ')[0]}.</h1>
        <p className="rd-summary">{meta.summary}</p>
      </header>

      <div className="rd-grid">
        <div className="rd-main">
          {role === 'athlete' && <AthleteCredentialCard did={user?.did} />}
          {role === 'guardian' && <GuardianChildren />}
          {role === 'registrar' && <RegistrarData athletes={athletes} schools={schools} error={dataError} />}
          {role === 'field_operator' && <FieldData athletes={athletes} online={online} error={dataError} />}

          {sections.map((section) => (
            <section key={section.title} className="rd-panel">
              <p className="rd-eyebrow">{section.title}</p>
              <div className="rd-actions">
                {section.actions.map((action) => <ActionCard key={action.to} action={action} />)}
              </div>
            </section>
          ))}

          {role === 'admin' && (
            <section className="rd-panel rd-overview" aria-labelledby="rd-overview-title">
              <p className="rd-eyebrow">Federation overview</p>
              <h3 className="rd-panel-title" id="rd-overview-title">The operating picture</h3>
              <Dashboard />
            </section>
          )}
        </div>

        <aside className="rd-side">
          <SessionCard />
          <RoleBrief meta={meta} />
          {cardHasLookup && <CardLookup />}
        </aside>
      </div>
    </div>
  );
}
