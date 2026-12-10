# AgeTrust Zimbabwe — Blockchain-Based Age Verification System

This project is a Blockchain-Based Age Verification System for youth athletes in Zimbabwe. The goal is to prevent age cheating in sports by building a secure digital ID system integrated with blockchain and biometrics.

## Mission

Build a working MVP (minimum viable product) that allows:

- School or tournament officials to register student-athletes
- A digital ID (DID) to be issued with linked verifiable credentials (VC)
- Biometric photo to be attached for uniqueness
- A tamper-proof birth date to be verified via web/mobile
- Organizers to scan or query and verify age eligibility instantly

## Quick Start

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
npm install
npm run db:init
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Database
```bash
cd db
npm install
npm run migrate
npm run migrate:seed
```

## Architecture

- **Backend:** Node.js/Express with clean architecture (domain, application, infrastructure, interface)
- **Frontend:** React + Vite + PWA
- **Smart Contracts:** Solidity/ERC-721 soulbound NFT (Hardhat)
- **Face Service:** Python/Flask + DeepFace
- **Database:** PostgreSQL

## Deployment

See `docs/DEPLOYMENT-RUNBOOK.md` for full deployment instructions.

## Documentation

- `docs/MATURITY-AUDIT-2026-12-01.md` — Technical maturity audit
- `docs/DEPLOYMENT-RUNBOOK.md` — Deployment guide
- `docs/PWA-AND-INSTITUTIONAL-FRAUD-ARCHITECTURE.md` — PWA and fraud architecture
- `backend/TESTING.md` — Test guide