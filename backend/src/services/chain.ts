import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const RPC_URL = process.env.BASE_SEPOLIA_RPC_URL ?? 'https://sepolia.base.org';
const ESCROW_ADDRESS = process.env.ESCROW_ADDRESS!;
const VAULT_COP_ADDRESS = process.env.VAULT_COP_ADDRESS!;
const MOCK_USDC_ADDRESS = process.env.MOCK_USDC_ADDRESS!;
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY!;
const EXPLORER_BASE_URL = process.env.EXPLORER_BASE_URL ?? 'https://sepolia.basescan.org';

const provider = new ethers.JsonRpcProvider(RPC_URL);
const oracleWallet = new ethers.Wallet(ORACLE_PRIVATE_KEY, provider);

const ESCROW_ABI = [
  'function createEscrow(bytes32 escrowId, address importer, address exporter, uint256 amount, uint64 deadline, bytes32 passportHash)',
  'function registerFunding(bytes32 escrowId, address funder)',
  'function release(bytes32 escrowId, bytes32 docHash)',
  'function refund(bytes32 escrowId)',
  'function getEscrow(bytes32 escrowId) view returns (address importer, address exporter, address funder, uint256 amount, uint64 deadline, uint8 state, bytes32 passportHash, bytes32 docHash)',
  'function oracle() view returns (address)',
  'function owner() view returns (address)',
  'event EscrowCreated(bytes32 indexed escrowId, address importer, address exporter, uint256 amount, bytes32 passportHash)',
  'event EscrowFunded(bytes32 indexed escrowId, address funder, uint256 amount)',
  'event EscrowReleased(bytes32 indexed escrowId, address exporter, uint256 amount, bytes32 docHash)',
];

const VAULT_ABI = [
  'function fundEscrow(bytes32 escrowId, address escrowContract, uint256 amount)',
  'function deposit(uint256 amount)',
  'function freeze(string reason)',
  'function unfreeze()',
  'function availableLiquidity() view returns (uint256)',
  'function totalDeposited() view returns (uint256)',
  'function totalLocked() view returns (uint256)',
  'function corridorName() view returns (string)',
  'function frozen() view returns (bool)',
];

const ERC20_ABI = [
  'function mint(address to, uint256 amount)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
];

const escrowContract = new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, oracleWallet);
const vaultContract = new ethers.Contract(VAULT_COP_ADDRESS, VAULT_ABI, oracleWallet);
const usdcContract = new ethers.Contract(MOCK_USDC_ADDRESS, ERC20_ABI, oracleWallet);

export async function createEscrowOnChain(params: {
  escrowId: string;
  importer: string;
  exporter: string;
  amountUsdc: number;
  deadlineUnix: number;
  passportHash: string;
}): Promise<string> {
  const escrowIdBytes32 = ethers.id(params.escrowId);
  const amountRaw = BigInt(Math.round(params.amountUsdc * 1e6));
  const passportHashBytes32 = ethers.id(params.passportHash);
  const importerAddr = oracleWallet.address;
  const exporterAddr = oracleWallet.address;

  console.log('[chain] createEscrow on-chain', {
    escrowId: params.escrowId,
    amount: amountRaw.toString(),
    deadline: params.deadlineUnix,
  });

  const tx = await escrowContract.createEscrow(
    escrowIdBytes32,
    importerAddr,
    exporterAddr,
    amountRaw,
    params.deadlineUnix,
    passportHashBytes32,
  );
  const receipt = await tx.wait();

  console.log('[chain] createEscrow tx:', receipt.hash);
  return receipt.hash;
}

export async function fundEscrowFromVault(params: {
  escrowId: string;
  vaultAddress: string;
  amountUsdc: number;
}): Promise<string> {
  const escrowIdBytes32 = ethers.id(params.escrowId);
  const amountRaw = BigInt(Math.round(params.amountUsdc * 1e6));

  console.log('[chain] fundEscrowFromVault on-chain', {
    escrowId: params.escrowId,
    amount: amountRaw.toString(),
  });

  const tx = await vaultContract.fundEscrow(
    escrowIdBytes32,
    ESCROW_ADDRESS,
    amountRaw,
  );
  const receipt = await tx.wait();

  // Register funding on escrow
  const regTx = await escrowContract.registerFunding(escrowIdBytes32, VAULT_COP_ADDRESS);
  await regTx.wait();

  console.log('[chain] fundEscrow tx:', receipt.hash);
  return receipt.hash;
}

export async function releaseEscrowOnChain(params: {
  escrowId: string;
  docHash: string;
}): Promise<string> {
  const escrowIdBytes32 = ethers.id(params.escrowId);
  const docHashBytes32 = ethers.id(params.docHash);

  console.log('[chain] releaseEscrow on-chain', {
    escrowId: params.escrowId,
    docHash: params.docHash,
  });

  const tx = await escrowContract.release(escrowIdBytes32, docHashBytes32);
  const receipt = await tx.wait();

  console.log('[chain] releaseEscrow tx:', receipt.hash);
  return receipt.hash;
}

export async function getEscrowState(escrowId: string): Promise<string> {
  const escrowIdBytes32 = ethers.id(escrowId);
  const result = await escrowContract.getEscrow(escrowIdBytes32);
  const stateEnum = ['None', 'Funded', 'Released', 'Refunded'];
  return stateEnum[Number(result[5])] ?? 'None';
}

export async function mintAndSeedVault(amount: number): Promise<string> {
  const amountRaw = BigInt(Math.round(amount * 1e6));

  // Mint USDC to oracle wallet
  const mintTx = await usdcContract.mint(oracleWallet.address, amountRaw);
  await mintTx.wait();

  // Approve vault to spend
  const approveTx = await usdcContract.approve(VAULT_COP_ADDRESS, amountRaw);
  await approveTx.wait();

  // Deposit into vault
  const depositTx = await vaultContract.deposit(amountRaw);
  const receipt = await depositTx.wait();

  console.log('[chain] vault seeded with', amount, 'USDC, tx:', receipt.hash);
  return receipt.hash;
}

export async function getVaultInfo(): Promise<{
  corridorName: string;
  totalDeposited: string;
  totalLocked: string;
  available: string;
  frozen: boolean;
}> {
  const [corridorName, totalDeposited, totalLocked, available, frozen] = await Promise.all([
    vaultContract.corridorName(),
    vaultContract.totalDeposited(),
    vaultContract.totalLocked(),
    vaultContract.availableLiquidity(),
    vaultContract.frozen(),
  ]);
  return {
    corridorName,
    totalDeposited: ethers.formatUnits(totalDeposited, 6),
    totalLocked: ethers.formatUnits(totalLocked, 6),
    available: ethers.formatUnits(available, 6),
    frozen,
  };
}

export async function freezeVault(reason: string): Promise<string> {
  console.log('[chain] freezeVault:', reason);
  const tx = await vaultContract.freeze(reason);
  const receipt = await tx.wait();
  return receipt.hash;
}

export async function unfreezeVault(): Promise<string> {
  console.log('[chain] unfreezeVault');
  const tx = await vaultContract.unfreeze();
  const receipt = await tx.wait();
  return receipt.hash;
}

export function getTxUrl(txHash: string): string {
  return `${EXPLORER_BASE_URL}/tx/${txHash}`;
}

export { ESCROW_ADDRESS, VAULT_COP_ADDRESS, MOCK_USDC_ADDRESS, oracleWallet, provider };
