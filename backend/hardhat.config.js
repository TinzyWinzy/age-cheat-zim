require('dotenv').config();
require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.20",
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  networks: {
    // Polygon Amoy testnet (Mumbai was retired in 2024). RPC_URL is the
    // generic deployment RPC, AMOY_RPC_URL overrides it for this network.
    amoy: { url: process.env.AMOY_RPC_URL || process.env.RPC_URL || 'https://rpc-amoy.polygon.technology', accounts: [process.env.PRIVATE_KEY || process.env.SIGNER_PRIVATE_KEY].filter(Boolean) },
    sepolia: { url: process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com', accounts: [process.env.PRIVATE_KEY || process.env.SIGNER_PRIVATE_KEY].filter(Boolean) },
    ...(process.env.POLYGON_RPC_URL ? { polygon: { url: process.env.POLYGON_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
    ...(process.env.CELO_RPC_URL ? { celo: { url: process.env.CELO_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
    ...(process.env.CELO_MAINNET_RPC_URL ? { celoMainnet: { url: process.env.CELO_MAINNET_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
  }
};
