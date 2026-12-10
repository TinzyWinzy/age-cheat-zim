# Blockchain deployment alternatives

AgeTrust mints each athlete credential as a soulbound NFT through the AthleteCredential contract in backend/contracts/TeamCardNFT.sol. Minting is non-blocking by design, so registration succeeds even while the chain is unconfigured, and /api/health reports blockchain as not-configured until three environment values exist. Those three values are RPC_URL, TEAM_CARD_NFT_ADDRESS and SIGNER_PRIVATE_KEY, and the backend refuses to construct the blockchain service unless all three are present.

## Recommended path for the partner demo

Polygon Amoy testnet is the fastest honest route to a live chain record. The public RPC endpoint at https://rpc-amoy.polygon.technology needs no account and no API key, although it is rate limited and better suited to a demo than to production traffic. Amoy replaced Mumbai, which Polygon retired, and the Hardhat config now carries an amoy network that falls back to that public endpoint when AMOY_RPC_URL is unset. Testnet POL for gas comes from the Polygon faucet at faucet.polygon.technology after selecting Amoy, and a deploy plus a handful of mints costs a fraction of one testnet token. The signer is a fresh wallet generated locally, funded by the faucet, and used both to deploy the contract and to mint. Because the contract is Ownable and minting is onlyOwner, the deployer wallet must be the same wallet stored as SIGNER_PRIVATE_KEY.

## Alternatives ranked

Ethereum Sepolia is the most recognised testnet and its public RPC at https://ethereum-sepolia-rpc.publicnode.com also needs no key. Sepolia ether comes from the Google Cloud faucet or sepoliafaucet.com, the Hardhat config carries a sepolia network for it, and the same three environment values apply unchanged. Choose Sepolia when the audience knows Ethereum by name.

Base Sepolia is a sensible third option when low fees matter more than name recognition, and it follows the identical pattern of a public RPC endpoint, a faucet funded deployer wallet, and the same contract bytecode.

A provider API key replaces the public RPC in every case above. Alchemy and Infura both offer free tiers, and the resulting URL such as the Alchemy Amoy endpoint goes into RPC_URL exactly as a public endpoint would. This is the production upgrade path because public endpoints rate limit under tournament load, and only the RPC_URL value changes.

A local Hardhat or Anvil chain works only against a locally running backend, since the production serverless deployment cannot reach a developer machine. It remains useful for contract tests and rehearsals, and it is not a demonstration path for the live site.

Mainnet deployment follows the same steps with real funds and a production custody arrangement, and it belongs after the pilot rather than before it.

## Signer custody options

The demo signer is a generated wallet private key held in the Vercel project environment. That is acceptable for testnet value and easy to rotate. Rotation means deploying or transferring contract ownership to a new wallet with the Ownable transfer, updating SIGNER_PRIVATE_KEY, and redeploying, since the contract restricts minting to the owner address.

A managed signer removes the raw key from application environment entirely. AWS KMS Ethereum signing, Turnkey, or Privy embedded wallets can hold the key material and sign through an API, and the backend wallet construction is the single place that would change. That work is justified once real credentials carry value, and it is not required to prove anchoring on testnet.

## Deployment steps on Amoy

Generate a wallet with node using the ethers dependency already in backend/node_modules, and keep the private key in backend/.env as PRIVATE_KEY only, never in git. Fund the wallet address from the Polygon faucet. Run the deploy script from the backend folder with the amoy network selected, which prints the deployed address and the three environment values. Set RPC_URL, TEAM_CARD_NFT_ADDRESS and SIGNER_PRIVATE_KEY in the Vercel project settings for the age-cheat-zim project, then push or redeploy so the serverless functions pick the values up. Register one athlete and confirm the response carries a null-free nft_token_id, then open /api/health and confirm blockchain reports ok with a block number. Revocation follows the same owner key through the existing flag athlete path.

## What this does not change

Credentials issued before anchoring carry nft_token_id null and stay verifiable through the database and hash chained audit log. Anchoring adds a public chain record for new credentials, and the audit view already explains the distinction honestly.
