const hre = require("hardhat");
const { ethers } = hre;

// Deploys AthleteCredential (soulbound ERC721) to the network selected by
// --network and prints the three environment values the backend needs.
// No sample mint is performed: minting a fake credential onto a real
// chain would pollute the registry the partner audits. The deploying
// wallet becomes contract owner, so PRIVATE_KEY (or SIGNER_PRIVATE_KEY)
// must be the wallet that will mint in production, which means the same
// key then goes into the deployment environment as SIGNER_PRIVATE_KEY.
async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error("No signer available. Set PRIVATE_KEY or SIGNER_PRIVATE_KEY in backend/.env before deploying.");
  }
  console.log("Deploying with account:", deployer.address);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance));

  const AthleteCredential = await ethers.getContractFactory("AthleteCredential");
  const athleteCredential = await AthleteCredential.deploy();
  await athleteCredential.waitForDeployment();
  const address = await athleteCredential.getAddress();

  console.log("AthleteCredential deployed to:", address);
  console.log("");
  console.log("Set these in the production environment (Vercel project settings):");
  console.log("RPC_URL=<the RPC endpoint used for this deployment>");
  console.log("TEAM_CARD_NFT_ADDRESS=" + address);
  console.log("SIGNER_PRIVATE_KEY=<the deploying wallet private key>");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
