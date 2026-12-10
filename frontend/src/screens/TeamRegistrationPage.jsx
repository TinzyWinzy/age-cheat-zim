import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import apiFetch from '../apiClient';
import { detectFaceFromFile } from '../faceDetection';
import GameCard from '../components/GameCard';

// Squad registration for a school representative. The team is created
// first, then every athlete is enrolled against the team id through the
// same registration API the single form uses, so each child still gets
// an individual DID, credential and encrypted birth certificate. The
// results render as printable individual game cards plus a link to the
// searchable team passport officials open at the gate.

const emptyRow = () => ({ name: '', dob: '', gender: 'Male', selfie: null, cert: null, faceState: 'idle' });

export default function TeamRegistrationPage() {
  const [schools, setSchools] = useState([]);
  const [team, setTeam] = useState({ name: '', school_id: '', sport: 'Soccer', season: String(new Date().getFullYear()), coachName: '' });
  const [rows, setRows] = useState([emptyRow(), emptyRow()]);
  const [sharedCert, setSharedCert] = useState(null);
  const [useSharedCert, setUseSharedCert] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [teamId, setTeamId] = useState(null);
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch('/schools');
        if (res.ok) setSchools(await res.json());
      } catch {
        setError('Could not load schools. Check the connection and reload.');
      }
    })();
  }, []);

  const updateRow = (index, patch) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const handleRowFile = async (index, field, file) => {
    updateRow(index, { [field]: file });
    if (field !== 'selfie' || !file) return;
    updateRow(index, { faceState: 'checking' });
    try {
      const result = await detectFaceFromFile(file);
      updateRow(index, { faceState: 'ok', embedding: result.embedding });
    } catch {
      updateRow(index, { faceState: 'fail', embedding: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setResults([]);
    const complete = rows.filter((r) => r.name.trim() && r.dob && r.selfie);
    if (!team.name.trim() || !team.school_id || complete.length === 0) {
      setError('Give the team a name and school, and complete at least one athlete row with a name, date of birth and photo.');
      return;
    }
    if (!useSharedCert && complete.some((r) => !r.cert)) {
      setError('Every athlete needs a birth certificate upload, or tick the single shared certificate option for this squad session.');
      return;
    }
    if (useSharedCert && !sharedCert) {
      setError('Choose the shared birth certificate file for the squad.');
      return;
    }

    setBusy(true);
    try {
      setProgress('Creating team record...');
      const teamRes = await apiFetch('/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: team.name, schoolId: team.school_id, sport: team.sport, season: team.season, coachName: team.coachName }),
      });
      const teamData = await teamRes.json().catch(() => ({}));
      if (!teamRes.ok) throw new Error(teamData.error?.message || 'Team creation failed.');
      setTeamId(teamData.id);

      const collected = [];
      for (let i = 0; i < complete.length; i += 1) {
        const row = complete[i];
        setProgress(`Enrolling ${row.name} (${i + 1} of ${complete.length})...`);
        try {
          const embedding = row.embedding || (await detectFaceFromFile(row.selfie)).embedding;
          const body = new FormData();
          body.append('name', row.name);
          body.append('dob', row.dob);
          body.append('gender', row.gender);
          body.append('school_id', team.school_id);
          body.append('sport', team.sport);
          body.append('team_id', teamData.id);
          body.append('embedding', JSON.stringify(embedding));
          body.append('birthCertificate', row.cert || sharedCert);
          const res = await apiFetch('/register-athlete', { method: 'POST', body });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error?.message || data.message || 'Registration failed.');
          collected.push({ ok: true, athlete: data, rowName: row.name });
        } catch (err) {
          collected.push({ ok: false, rowName: row.name, error: err.message });
        }
        setResults([...collected]);
      }
      setProgress('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const schoolName = schools.find((s) => String(s.id) === String(team.school_id))?.name;
  const successes = results.filter((r) => r.ok);

  return (
    <Container className="py-4" style={{ background: 'var(--at-surface-page)', minHeight: '100vh' }}>
      <Row className="justify-content-center">
        <Col lg={10}>
          <h2 style={{ fontWeight: 800, color: 'var(--at-brand-primary)' }}>Register a team</h2>
          <p className="text-muted mb-4">
            Enrol a whole squad in one session. Every athlete receives an individual DID, a signed credential and a
            printable game card, grouped under one team passport officials can open at the gate.
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Card className="mb-4 shadow-sm">
              <Card.Header><strong>Team</strong></Card.Header>
              <Card.Body>
                <Row className="g-3">
                  <Col md={4}>
                    <Form.Label>Team name</Form.Label>
                    <Form.Control required value={team.name} onChange={(e) => setTeam({ ...team, name: e.target.value })} placeholder="Mbare U14 Soccer" />
                  </Col>
                  <Col md={4}>
                    <Form.Label>School</Form.Label>
                    <Form.Select required value={team.school_id} onChange={(e) => setTeam({ ...team, school_id: e.target.value })}>
                      <option value="">Select school</option>
                      {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Form.Select>
                  </Col>
                  <Col md={2}>
                    <Form.Label>Sport</Form.Label>
                    <Form.Control required value={team.sport} onChange={(e) => setTeam({ ...team, sport: e.target.value })} />
                  </Col>
                  <Col md={2}>
                    <Form.Label>Season</Form.Label>
                    <Form.Control required value={team.season} onChange={(e) => setTeam({ ...team, season: e.target.value })} />
                  </Col>
                  <Col md={4}>
                    <Form.Label>Coach name (optional)</Form.Label>
                    <Form.Control value={team.coachName} onChange={(e) => setTeam({ ...team, coachName: e.target.value })} />
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            <Card className="mb-4 shadow-sm">
              <Card.Header className="d-flex justify-content-between align-items-center">
                <strong>Athletes</strong>
                <Button size="sm" variant="outline-primary" onClick={() => setRows([...rows, emptyRow()])} disabled={rows.length >= 30}>
                  <i className="bi bi-person-plus me-1"></i>Add athlete
                </Button>
              </Card.Header>
              <Card.Body>
                {rows.map((row, index) => (
                  <Row key={index} className="g-2 mb-3 align-items-end border-bottom pb-3">
                    <Col md={3}>
                      <Form.Label className="small mb-1">Full name</Form.Label>
                      <Form.Control value={row.name} onChange={(e) => updateRow(index, { name: e.target.value })} placeholder="Athlete legal name" />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small mb-1">Date of birth</Form.Label>
                      <Form.Control type="date" value={row.dob} onChange={(e) => updateRow(index, { dob: e.target.value })} />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small mb-1">Gender</Form.Label>
                      <Form.Select value={row.gender} onChange={(e) => updateRow(index, { gender: e.target.value })}>
                        <option>Male</option><option>Female</option><option>Other</option>
                      </Form.Select>
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small mb-1">Photo</Form.Label>
                      <Form.Control type="file" accept="image/*" onChange={(e) => handleRowFile(index, 'selfie', e.target.files?.[0] || null)} />
                      {row.faceState === 'checking' && <div className="small text-info mt-1"><Spinner animation="border" size="sm" className="me-1" />Reading face...</div>}
                      {row.faceState === 'ok' && <div className="small text-success mt-1"><i className="bi bi-check-circle-fill me-1"></i>Face ready</div>}
                      {row.faceState === 'fail' && <div className="small text-danger mt-1">No face found in this photo. Use a front facing, well lit photo.</div>}
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small mb-1">Birth certificate</Form.Label>
                      <Form.Control type="file" accept="application/pdf" disabled={useSharedCert} onChange={(e) => handleRowFile(index, 'cert', e.target.files?.[0] || null)} />
                    </Col>
                    <Col md={1}>
                      <Button variant="outline-danger" size="sm" disabled={rows.length <= 1} onClick={() => setRows(rows.filter((_, i) => i !== index))}>
                        <i className="bi bi-trash"></i>
                      </Button>
                    </Col>
                  </Row>
                ))}

                <Form.Check
                  className="mt-2"
                  checked={useSharedCert}
                  onChange={(e) => setUseSharedCert(e.target.checked)}
                  label="Use one shared birth certificate file for this squad session (for example a scanned class register extract)"
                />
                {useSharedCert && (
                  <div className="mt-2" style={{ maxWidth: '420px' }}>
                    <Form.Control type="file" accept="application/pdf" onChange={(e) => setSharedCert(e.target.files?.[0] || null)} />
                  </div>
                )}

                <div className="d-flex align-items-center gap-3 mt-4">
                  <Button type="submit" variant="primary" size="lg" disabled={busy}>
                    {busy ? (<><Spinner animation="border" size="sm" className="me-2" />{progress || 'Working...'}</>) : 'Register squad and issue game cards'}
                  </Button>
                  {busy && <span className="small text-muted">Each athlete is enrolled against the team as their turn completes. A failed row does not stop the squad.</span>}
                </div>
              </Card.Body>
            </Card>
          </Form>

          {results.length > 0 && (
            <Card className="shadow-sm">
              <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <strong>Squad game cards <Badge bg="success">{successes.length} issued</Badge></strong>
                <div className="d-flex gap-2">
                  {teamId && <Link className="btn btn-outline-primary btn-sm" to={`/team/${teamId}`}>Open team passport</Link>}
                  <Button size="sm" variant="primary" onClick={() => window.print()} disabled={successes.length === 0}>
                    <i className="bi bi-printer me-1"></i>Print individual cards
                  </Button>
                </div>
              </Card.Header>
              <Card.Body>
                {results.filter((r) => !r.ok).map((r) => (
                  <Alert key={r.rowName} variant="danger">Registration failed for {r.rowName}. {r.error}</Alert>
                ))}
                <div className="print-area" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  {successes.map((r) => (
                    <GameCard key={r.athlete.did} athlete={r.athlete} schoolName={schoolName} />
                  ))}
                </div>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </Container>
  );
}
