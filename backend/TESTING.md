# Testing Guide

## Test Layers

```
        ┌──────────┐
        │   E2E    │  Playwright / Cypress (not yet)
        ├──────────┤
        │   API    │  Supertest + Mocha (mock external services)
        ├──────────┤
        │  Domain  │  Pure unit tests, zero deps
        ├──────────┤
        │  Smart   │  Hardhat + Chai (blockchain)
        │ Contract │
        └──────────┘
```

---

## Quick Start

```bash
cd backend

# Domain tests (pure logic, no DB needed)
npm run test:domain

# API integration tests (requires PostgreSQL)
npm run test:api

# All backend tests
npm test

# Lint check
npm run lint
```

---

## 1. Domain Tests (40 tests, 0 external deps)

**Location:** `backend/test/domain/`

These test pure business logic — no database, no HTTP, no blockchain.

| File | Tests | What it covers |
|------|-------|----------------|
| `age.test.js` | 7 | Age calculation, eligibility (10-18), edge cases |
| `did.test.js` | 9 | DID format validation, eth address extraction, equality |
| `biometric-hash.test.js` | 9 | Embedding distance, match threshold, serialization |
| `athlete.test.js` | 8 | Entity creation, eligibility, revocation, JSON output |
| `errors.test.js` | 7 | Domain error hierarchy, codes, status |

**Run:** `npm run test:domain`

### Writing a domain test

```js
const { expect } = require('chai');
const { Age } = require('../../src/domain/value-objects/age');

describe('Age', () => {
  it('should mark 15 as eligible', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 15);
    expect(Age.fromDateOfBirth(dob).isEligible()).to.be.true;
  });
});
```

**Rule:** No imports from `infrastructure/`, `interface/`, or any npm library. Only test domain entities, value objects, and errors.

---

## 2. API Integration Tests (7+ tests, requires PostgreSQL)

**Location:** `backend/test/api/`

These test the Express routes end-to-end with a real database.

| File | Tests | What it covers |
|------|-------|----------------|
| `health.test.js` | 2 | Health endpoint, 404 handling |
| `validation.test.js` | 5 | Input validation on register + flag routes |
| `schools.test.js` | 1 | School list endpoint |
| `dashboard.test.js` | 1 | Dashboard stats |
| `verify.test.js` | 1 | DID verification (404 case) |
| `activity-log.test.js` | 1 | Recent activity log |

**Run:** `npm run test:api`

### Setup

Tests auto-detect the DB. Set `DATABASE_URL` or it defaults to `localhost:5433` (Docker Compose). If no DB is available, DB-dependent tests are gracefully skipped (shown as `pending`).

### Writing an API test

```js
const { expect } = require('chai');
const request = require('supertest');
const { createTestPool, cleanDatabase, seedSchools, getApp, skipIfNoDB } = require('../helpers/setup');

describe('GET /api/athletes', () => {
  let app, pool;

  before(async () => {
    pool = await createTestPool();
    await cleanDatabase(pool);
    app = getApp();
  });

  after(async () => { if (pool) await pool.end(); });

  it('should return athlete list', async function () {
    skipIfNoDB(pool, this);
    const res = await request(app).get('/api/athletes');
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an('array');
  });
});
```

---

## 3. Smart Contract Tests (15 tests, requires Hardhat + local node)

**Location:** `backend/test/Lock.js`, `backend/test/AthleteCredential.js`

**Run:** `npm run test:contracts`

These test the Solidity contracts using Hardhat's local network. No real blockchain needed.

---

## 4. Frontend Tests (not yet set up)

**Location:** `frontend/src/components/__tests__/`

**Run:** `cd frontend && npm test`

### Setup

Frontend uses Create React App's built-in Jest + React Testing Library.

```bash
cd frontend
npm install
npm test
```

### Writing a frontend test

```js
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../Navbar';

test('renders navigation', () => {
  render(<MemoryRouter><Navbar /></MemoryRouter>);
  expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
});
```

Components that use `react-router-dom` must be wrapped in `<MemoryRouter>`.

---

## 5. CI Pipeline

Defined in `.github/workflows/ci.yml` — runs on every PR + push to `main`:

| Job | Command | Deps |
|-----|---------|------|
| `backend-domain-test` | `npm run test:domain` | None |
| `backend-test` | `npm test` | PostgreSQL service |
| `backend-lint` | `npm run lint` | None |
| `frontend-lint` | `npx eslint src/` | Node |
| `frontend-build` | `npm run build` | Node |
| `solidity-compile` | `npx hardhat compile` | Node |

---

## 6. Common Patterns

### Mocking external services

Use cases accept dependencies via constructor injection. Mock any service in tests:

```js
const mockBiometricService = {
  extractEmbedding: async () => [0.1, 0.2, 0.3],
  compareEmbeddings: async () => ({ match: false, bestScore: 15, bestIdx: -1 }),
};
const useCase = new RegisterAthleteUseCase({
  athleteRepo, ipfsService, biometricService: mockBiometricService, ...
});
```

### Testing error codes

All API errors follow `{ error: { code, message } }`:

```js
expect(res.body).to.have.nested.property('error.code', 'VALIDATION_ERROR');
expect(res.body).to.have.nested.property('error.message');
```

Domain errors are thrown directly and caught by the Express error middleware.

---

## 7. Coverage

Run with `c8` (built into Node 18+):

```bash
npx c8 npm test
```

Target: >80% on `src/domain/`, >60% on `src/application/`, >40% on `src/infrastructure/`.
