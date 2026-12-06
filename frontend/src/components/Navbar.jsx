import React, { useState } from 'react';
import { Navbar, Nav, Container, NavDropdown, Badge, Button } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import { Modal } from 'react-bootstrap';
import { useInstallPrompt, useOnlineStatus, isIOS } from '../hooks/usePwa';
import { useAuth } from '../contexts/AuthContext';

const HelpModal = ({ show, handleClose }) => (
  <Modal show={show} onHide={handleClose} centered>
    <Modal.Header closeButton>
      <Modal.Title>Help & FAQ</Modal.Title>
    </Modal.Header>
    <Modal.Body>
      <h5>What is AgeTrust?</h5>
      <p>AgeTrust Zimbabwe is a national platform to verify athlete age and identity, ensuring fair play and compliance with Ministry of Sport policy. Powered by blockchain and biometrics.</p>
      <h5>What is a DID?</h5>
      <p>A Decentralized Identifier (DID) is a digital ID you control, secured by blockchain.</p>
      <h5>What is a Verifiable Credential?</h5>
      <p>A digital certificate proving your age, identity, and eligibility, cryptographically signed and tamper-proof.</p>
      <h5>How is my privacy protected?</h5>
      <p>We use encryption and only store biometric hashes, never raw images. Only authorized officials can access your data.</p>
      <h5>What if my credential is revoked?</h5>
      <p>You will see a red status. Contact your school or the Ministry for support.</p>
    </Modal.Body>
    <Modal.Footer>
      <Button variant="secondary" onClick={handleClose}>Close</Button>
    </Modal.Footer>
  </Modal>
);

const InstallModal = ({ show, handleClose }) => (
  <Modal show={show} onHide={handleClose} centered>
    <Modal.Header closeButton>
      <Modal.Title>Install AgeTrust on your phone</Modal.Title>
    </Modal.Header>
    <Modal.Body>
      {isIOS() ? (
        <ol className="mb-0">
          <li>Tap the <strong>Share</strong> button in Safari.</li>
          <li>Choose <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong>. AgeTrust opens full-screen, like an app.</li>
        </ol>
      ) : (
        <ol className="mb-0">
          <li>Open the browser menu (three dots).</li>
          <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
          <li>Confirm. AgeTrust opens full-screen, like an app.</li>
        </ol>
      )}
      <p className="text-muted mt-3 mb-0">
        <small>
          Installing keeps the last-loaded verification records available when the signal drops at a venue.
          It does <strong>not</strong> enable enrolment. New registrations require a connection.
        </small>
      </p>
    </Modal.Body>
    <Modal.Footer>
      <Button variant="secondary" onClick={handleClose}>Close</Button>
    </Modal.Footer>
  </Modal>
);

const AppNavbar = () => {
  const [showHelp, setShowHelp] = useState(false);
  const handleHelpOpen = () => setShowHelp(true);
  const handleHelpClose = () => setShowHelp(false);
  const online = useOnlineStatus();
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();

  const role = user?.role;

  return (
    <>
      {!online && (
        <div style={{ background: 'var(--at-warning-bg)', color: 'var(--at-warning-text)', textAlign: 'center', padding: '8px 0', fontSize: 13, fontWeight: 600 }} role="status">
          <i className="bi bi-cloud-slash me-2" />
          <strong>Offline.</strong> Verification is limited to records already loaded on this device.
        </div>
      )}
      <Navbar expand="lg" sticky="top">
        <Container>
          <LinkContainer to="/">
            <Navbar.Brand style={{ color: 'var(--at-neutral-0)', fontWeight: 800 }}>
              <i className="bi bi-shield-check me-2" style={{ color: 'var(--at-brand-accent)' }}></i>
              AgeTrust Zimbabwe
            </Navbar.Brand>
          </LinkContainer>
          <Navbar.Toggle aria-controls="basic-navbar-nav" style={{ borderColor: 'rgba(255,255,255,0.3)' }} />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="ms-auto align-items-center">
              {isAuthenticated && (
                <>
                  <LinkContainer to="/dashboard">
                    <Nav.Link>Workspace</Nav.Link>
                  </LinkContainer>
                  {(role === 'registrar' || role === 'admin') && (
                    <LinkContainer to="/register">
                      <Nav.Link>Register Athlete</Nav.Link>
                    </LinkContainer>
                  )}
                  {(role === 'field_operator' || role === 'admin' || role === 'registrar') && (
                    <LinkContainer to="/verify">
                      <Nav.Link>Verify ID</Nav.Link>
                    </LinkContainer>
                  )}
                  {(role === 'field_operator' || role === 'admin') && (
                    <NavDropdown title="Tools" id="tools-dropdown">
                      <LinkContainer to="/camera-check"><NavDropdown.Item>Camera Check</NavDropdown.Item></LinkContainer>
                      <LinkContainer to="/roster"><NavDropdown.Item>Roster</NavDropdown.Item></LinkContainer>
                      <LinkContainer to="/offline-queue"><NavDropdown.Item>Offline Queue</NavDropdown.Item></LinkContainer>
                    </NavDropdown>
                  )}
                  {(role === 'admin' || role === 'adjudicator') && (
                    <NavDropdown title="Monitoring" id="monitoring-dropdown">
                      {role === 'admin' && (
                        <>
                          <LinkContainer to="/logs"><NavDropdown.Item>Blockchain Logs</NavDropdown.Item></LinkContainer>
                          <LinkContainer to="/fraud-alerts"><NavDropdown.Item>Fraud Alerts</NavDropdown.Item></LinkContainer>
                          <LinkContainer to="/schools"><NavDropdown.Item>Schools</NavDropdown.Item></LinkContainer>
                          <LinkContainer to="/registrars"><NavDropdown.Item>Registrars</NavDropdown.Item></LinkContainer>
                        </>
                      )}
                      {(role === 'adjudicator' || role === 'admin') && (
                        <>
                          <LinkContainer to="/cases"><NavDropdown.Item>Adjudication Cases</NavDropdown.Item></LinkContainer>
                          <LinkContainer to="/panel-notifications"><NavDropdown.Item>Panel Notifications</NavDropdown.Item></LinkContainer>
                        </>
                      )}
                      {role === 'admin' && (
                        <>
                          <LinkContainer to="/registry-docs"><NavDropdown.Item>Registry API Docs</NavDropdown.Item></LinkContainer>
                          <LinkContainer to="/anchor-audit"><NavDropdown.Item>Anchor Audit</NavDropdown.Item></LinkContainer>
                        </>
                      )}
                    </NavDropdown>
                  )}
                  {(role === 'dha_officer' || role === 'admin') && (
                    <NavDropdown title="Registry" id="registry-dropdown">
                      <LinkContainer to="/registry-docs"><NavDropdown.Item>API Docs</NavDropdown.Item></LinkContainer>
                      <LinkContainer to="/anchor-audit"><NavDropdown.Item>Anchor Audit</NavDropdown.Item></LinkContainer>
                    </NavDropdown>
                  )}
                </>
              )}
              <Nav.Link onClick={handleHelpOpen} className="d-flex align-items-center">
                <i className="bi bi-question-circle-fill me-1" style={{ color: 'var(--at-warning)' }} /> Help
              </Nav.Link>
              {isAuthenticated ? (
                <div className="d-flex align-items-center ms-lg-2 gap-2">
                  <span className="text-white" style={{ fontSize: 12, fontWeight: 600 }}>{user.name}</span>
                  <span className="badge" style={{ background: 'var(--at-info-bg)', color: 'var(--at-info-text)', fontSize: 10 }}>{user.role}</span>
                  <Button variant="outline-light" size="sm" onClick={logout}>Logout</Button>
                </div>
              ) : (
                <LinkContainer to="/login">
                  <Button variant="outline-light" size="sm" className="ms-lg-2">Login</Button>
                </LinkContainer>
              )}
              {installed ? (
                <Badge bg="success" className="ms-lg-2 my-2 my-lg-0 align-self-lg-center">
                  <i className="bi bi-phone me-1" /> Installed
                </Badge>
              ) : (
                <Button
                  variant="outline-light"
                  size="sm"
                  className="ms-lg-2 my-2 my-lg-0"
                  onClick={() => (canInstall ? promptInstall() : setShowInstallHelp(true))}
                >
                  <i className="bi bi-download me-1" /> Install app
                </Button>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
        <HelpModal show={showHelp} handleClose={handleHelpClose} />
        <InstallModal show={showInstallHelp} handleClose={() => setShowInstallHelp(false)} />
      </Navbar>
    </>
  );
};

export default AppNavbar;