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
    ...(process.env.RPC_URL ? { mumbai: { url: process.env.RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
    ...(process.env.POLYGON_RPC_URL ? { polygon: { url: process.env.POLYGON_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
    ...(process.env.CELO_RPC_URL ? { celo: { url: process.env.CELO_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
    ...(process.env.CELO_MAINNET_RPC_URL ? { celoMainnet: { url: process.env.CELO_MAINNET_RPC_URL, accounts: [process.env.PRIVATE_KEY].filter(Boolean) } } : {}),
  }
};
