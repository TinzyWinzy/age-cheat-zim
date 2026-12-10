# AgeTrust Zimbabwe — Deployment Runbook

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or Vercel Postgres / Neon / Supabase)
- Python 3.10+ (for face service, optional)
- Vercel CLI (`npm i -g vercel`)

## Environment Variables

Set these in the Vercel dashboard or `.env`:

### Backend (required)
| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | Frontend URL (e.g., `https://your-app.vercel.app`) |

### Backend (optional)
| Variable | Description |
|---|---|
| `PINATA_API_KEY` | Pinata IPFS API key |
| `PINATA_API_SECRET` | Pinata IPFS secret |
| `FACE_SERVICE_URL` | Face recognition service URL |
| `FACE_SERVICE_URL_COMPARE` | Face comparison service URL |
| `RPC_URL` | Blockchain RPC endpoint |
| `TEAM_CARD_NFT_ADDRESS` | Deployed contract address |
| `SIGNER_PRIVATE_KEY` | Contract owner private key |
| `ISSUER_PRIVATE_KEY` | VC issuer private key |
| `API_KEYS` | Comma-separated API keys for officials |
| `ADMIN_API_KEYS` | Comma-separated admin API keys |
| `RATE_LIMIT_MAX` | General rate limit (default 100/min) |
| `REGISTER_RATE_LIMIT_MAX` | Registration rate limit (default 10/min) |
| `VERIFY_RATE_LIMIT_MAX` | Verification rate limit (default 500/min) |

## Deployment Steps

### 1. Database Setup
```bash
# Run migrations
cd db && npm run migrate

# Seed schools
cd db && npm run migrate:seed
```

### 2. Smart Contract Deployment (optional)
```bash
cd backend
npx hardhat compile
# Deploy to testnet
npx hardhat run scripts/deploy.js --network mumbai
```

### 3. Vercel Deployment
```bash
# Login to Vercel
vercel login

# Deploy
vercel --prod

# Set environment variables
vercel env add DATABASE_URL production
vercel env add CORS_ORIGIN production
# ... add all required variables
```

### 4. Face Service Deployment (optional)
The face service can be deployed separately to Render, Railway, or as a Vercel Python function.
```bash
cd backend/face_service
# Deploy to your preferred platform
```

## Post-Deployment Verification

1. Check health endpoint: `GET /api/health`
2. Register a test athlete: `POST /api/register-athlete`
3. Verify an athlete: `GET /api/verify/:did`
4. Check dashboard: `GET /api/dashboard-stats`

## Rollback

```bash
vercel rollback
```