import { createThirdwebClient } from 'thirdweb';
import dotenv from 'dotenv';

dotenv.config();

// Initialize thirdweb client
let client: ReturnType<typeof createThirdwebClient> | null = null;

export function getThirdwebClient(): ReturnType<typeof createThirdwebClient> {
  if (!client) {
    client = createThirdwebClient({
      secretKey: process.env.THIRDWEB_SECRET_KEY ?? '',
    });
  }
  return client;
}

// Stub functions — will be wired to real contracts after deploy
export async function createEscrowOnChain(params: {
  escrowId: string;
  importer: string;
  exporter: string;
  amountUsdc: number;
  deadlineUnix: number;
  passportHash: string;
}): Promise<string> {
  console.log('[chain] createEscrow (stub)', params);
  return `0x${Math.random().toString(16).slice(2)}`;
}

export async function releaseEscrowOnChain(params: {
  escrowId: string;
  docHash: string;
}): Promise<string> {
  console.log('[chain] releaseEscrow (stub)', params);
  return `0x${Math.random().toString(16).slice(2)}`;
}

export async function fundEscrowFromVault(params: {
  escrowId: string;
  vaultAddress: string;
  amountUsdc: number;
}): Promise<string> {
  console.log('[chain] fundEscrow from vault (stub)', params);
  return `0x${Math.random().toString(16).slice(2)}`;
}

export async function getEscrowState(escrowId: string): Promise<string> {
  console.log('[chain] getEscrowState (stub)', escrowId);
  return 'Funded';
}
