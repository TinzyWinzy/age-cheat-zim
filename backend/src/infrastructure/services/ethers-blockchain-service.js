const { ethers } = require('ethers');
const { BlockchainService } = require('../../domain/ports/blockchain-service');

class EthersBlockchainService extends BlockchainService {
  constructor(config) {
    super();
    if (!config.contractAddress || !config.rpcUrl || !config.signerPrivateKey) {
      throw new Error('Blockchain requires contractAddress, rpcUrl, and signerPrivateKey');
    }
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl, undefined, { staticNetwork: true });
    const wallet = new ethers.Wallet(config.signerPrivateKey, this.provider);
    const abi = require('../../../contracts/AthleteCredential.json').abi;
    this.contract = new ethers.Contract(config.contractAddress, abi, wallet);
    this.config = config;
  }

  async mintCredential(athleteAddress, did, vcIpfsHash, biometricHash, tokenUri) {
    if (!ethers.isAddress(athleteAddress)) {
      throw new Error('Invalid athlete wallet address: ' + athleteAddress);
    }
    // Convert the biometric hash string to bytes32 for on-chain storage.
    // ethers.keccak256 hashes the full string so it fits in a bytes32 field
    // without truncation, preserving uniqueness for duplicate detection.
    const biometricBytes32 = ethers.keccak256(ethers.toUtf8Bytes(biometricHash));
    const tx = await this.contract.mintCredential(
      athleteAddress, did, vcIpfsHash,
      biometricBytes32,
      tokenUri
    );
    const receipt = await tx.wait();
    const event = receipt.events && receipt.events[0];
    const tokenId = event ? event.args.tokenId.toString() : null;
    return { tokenId };
  }

  async revokeCredential(tokenId, reason) {
    const tx = await this.contract.revokeCredential(tokenId, reason);
    await tx.wait();
  }
}

module.exports = { EthersBlockchainService };
