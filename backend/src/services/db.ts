import { Trade, TradeSchema } from '../types';

const store = new Map<string, Trade>();

export function getTrade(id: string): Trade | undefined {
  return store.get(id);
}

export function setTrade(id: string, trade: Trade): void {
  store.set(id, trade);
}

export function getAllTrades(): Trade[] {
  return Array.from(store.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function deleteTrade(id: string): void {
  store.delete(id);
}
