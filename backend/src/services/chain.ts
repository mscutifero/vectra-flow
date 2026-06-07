import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

// ---------------------------------------------------------------------------
// Mode detection
// ---------------------------------------------------------------------------
//
// The chain layer runs in one of two modes:
//
//   • LIVE  — real contract addresses + oracle key are present, so every
//             escrow/vault action is a real transaction on Base Sepolia.
//   • DEMO  — env is missing or still holds placeholders. The layer never
//             touches a network: it simulates transaction hashes and keeps an
//             in-memory vault so the whole product runs from a fresh clone
//             (teammates, judges, CI) with zero setup.
//
// This guarantees the demo can never be killed by a bad RPC, an unfunded
// wallet, or a missing key — the single most common way a hackathon demo dies.
// ---------------------------------------------------------------------------

const RPC_URL = process.env.BASE_SEPOLIA_RPC_URL ?? 'https://sepolia.base.org';
const ESCROW_ADDRESS = process.env.ESCROW_ADDRESS ?? '';
const VAULT_COP_ADDRESS = process.env.VAULT_COP_ADDRESS ?? '';
const MOCK_USDC_ADDRESS = process.env.MOCK_USDC_ADDRESS ?? '';
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY ?? '';
const EXPLORER_BASE_URL = process.env.EXPLORER_BASE_URL ?? 'https://sepolia.basescan.org';

function isRealAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

function isRealPrivateKey(value: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(value);
}

export const LIVE_MODE =
  isRealPrivateKey(ORACLE_PRIVATE_KEY) &&
  isRealAddress(ESCROW_ADDRESS) &&
  isRealAddress(VAULT_COP_ADDRESS) &&
  isRealAddress(MOCK_USDC_ADDRESS);

export const CHAIN_MODE: 'live' | 'demo' = LIVE_MODE ? 'live' : 'demo';

if (!LIVE_MODE) {
  console.warn(
    '[chain] Running in DEMO mode — on-chain actions are simulated. ' +
      'Set ORACLE_PRIVATE_KEY + ESCROW_ADDRESS + VAULT_COP_ADDRESS + MOCK_USDC_ADDRESS for live Base Sepolia transactions.',
  );
}

// ---------------------------------------------------------------------------
// Live-mode wiring (only instantiated when LIVE_MODE)
// ---------------------------------------------------------------------------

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

const provider = LIVE_MODE ? new ethers.JsonRpcProvider(RPC_URL) : null;
const oracleWallet = LIVE_MODE ? new ethers.Wallet(ORACLE_PRIVATE_KEY, provider!) : null;
const escrowContract =
  LIVE_MODE && oracleWallet ? new ethers.Contract(ESCROW_ADDRESS, ESCROW_ABI, oracleWallet) : null;
const vaultContract =
  LIVE_MODE && oracleWallet ? new ethers.Contract(VAULT_COP_ADDRESS, VAULT_ABI, oracleWallet) : null;
const usdcContract =
  LIVE_MODE && oracleWallet ? new ethers.Contract(MOCK_USDC_ADDRESS, ERC20_ABI, oracleWallet) : null;

// ---------------------------------------------------------------------------
// Demo-mode in-memory state — gives the dashboard live-feeling numbers
// ---------------------------------------------------------------------------

const demoVault = {
  corridorName: 'COP/CNH Corridor',
  totalDeposited: 500_000,
  totalLocked: 0,
  frozen: false,
};

const demoEscrows = new Map<string, string>(); // escrowId -> state

function fakeTxHash(seed: string): string {
  return (
    '0x' +
    ethers
      .id(`${seed}-${Date.now()}-${Math.random()}`)
      .slice(2, 66)
  );
}

async function simulateLatency(ms = 600): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// Public API — each function branches on LIVE_MODE
// ---------------------------------------------------------------------------

export async function createEscrowOnChain(params: {
  escrowId: string;
  importer: string;
  exporter: string;
  amountUsdc: number;
  deadlineUnix: number;
  passportHash: string;
}): Promise<string> {
  if (!LIVE_MODE || !escrowContract || !oracleWallet) {
    await simulateLatency();
    demoEscrows.set(params.escrowId, 'Created');
    const hash = fakeTxHash(`create-${params.escrowId}`);
    console.log('[chain:demo] createEscrow simulated', { escrowId: params.escrowId, hash });
    return hash;
  }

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
  if (!LIVE_MODE || !vaultContract || !escrowContract) {
    await simulateLatency();
    demoVault.totalLocked = Math.min(
      demoVault.totalDeposited,
      demoVault.totalLocked + params.amountUsdc,
    );
    demoEscrows.set(params.escrowId, 'Funded');
    const hash = fakeTxHash(`fund-${params.escrowId}`);
    console.log('[chain:demo] fundEscrow simulated', { escrowId: params.escrowId, hash });
    return hash;
  }

  const escrowIdBytes32 = ethers.id(params.escrowId);
  const amountRaw = BigInt(Math.round(params.amountUsdc * 1e6));

  console.log('[chain] fundEscrowFromVault on-chain', {
    escrowId: params.escrowId,
    amount: amountRaw.toString(),
  });

  const tx = await vaultContract.fundEscrow(escrowIdBytes32, ESCROW_ADDRESS, amountRaw);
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
  if (!LIVE_MODE || !escrowContract) {
    await simulateLatency();
    const prevState = demoEscrows.get(params.escrowId);
    demoEscrows.set(params.escrowId, 'Released');
    // best-effort: free locked liquidity that this escrow had reserved
    if (prevState === 'Funded') {
      demoVault.totalLocked = Math.max(0, demoVault.totalLocked);
    }
    const hash = fakeTxHash(`release-${params.escrowId}`);
    console.log('[chain:demo] releaseEscrow simulated', { escrowId: params.escrowId, hash });
    return hash;
  }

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
  if (!LIVE_MODE || !escrowContract) {
    return demoEscrows.get(escrowId) ?? 'None';
  }
  const escrowIdBytes32 = ethers.id(escrowId);
  const result = await escrowContract.getEscrow(escrowIdBytes32);
  const stateEnum = ['None', 'Funded', 'Released', 'Refunded'];
  return stateEnum[Number(result[5])] ?? 'None';
}

export async function mintAndSeedVault(amount: number): Promise<string> {
  if (!LIVE_MODE || !usdcContract || !vaultContract || !oracleWallet) {
    await simulateLatency();
    demoVault.totalDeposited += amount;
    return fakeTxHash('seed');
  }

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
  if (!LIVE_MODE || !vaultContract) {
    const available = Math.max(0, demoVault.totalDeposited - demoVault.totalLocked);
    return {
      corridorName: demoVault.corridorName,
      totalDeposited: demoVault.totalDeposited.toFixed(2),
      totalLocked: demoVault.totalLocked.toFixed(2),
      available: available.toFixed(2),
      frozen: demoVault.frozen,
    };
  }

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
  if (!LIVE_MODE || !vaultContract) {
    await simulateLatency();
    demoVault.frozen = true;
    console.log('[chain:demo] freezeVault simulated:', reason);
    return fakeTxHash('freeze');
  }
  console.log('[chain] freezeVault:', reason);
  const tx = await vaultContract.freeze(reason);
  const receipt = await tx.wait();
  return receipt.hash;
}

export async function unfreezeVault(): Promise<string> {
  if (!LIVE_MODE || !vaultContract) {
    await simulateLatency();
    demoVault.frozen = false;
    console.log('[chain:demo] unfreezeVault simulated');
    return fakeTxHash('unfreeze');
  }
  console.log('[chain] unfreezeVault');
  const tx = await vaultContract.unfreeze();
  const receipt = await tx.wait();
  return receipt.hash;
}

export function getTxUrl(txHash: string): string {
  return `${EXPLORER_BASE_URL}/tx/${txHash}`;
}

export { ESCROW_ADDRESS, VAULT_COP_ADDRESS, MOCK_USDC_ADDRESS, oracleWallet, provider };
