import { sessionsApi } from "@/lib/api";
import type { PassCategory } from "@/types/parking";

export interface QueuedGateTimeIn {
  clientRequestId: string;
  queuedAt: string;
  payload: {
    slotId?: number;
    autoAssign?: boolean;
    plateNumber: string;
    vehicleTypeId: string;
    passCategory: PassCategory;
    stickerNumber?: string;
    vipName?: string;
    driverName?: string;
    notes?: string;
  };
}

const QUEUE_KEY = "parkwise_offline_gate_queue_v1";

export function readOfflineQueue(): QueuedGateTimeIn[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedGateTimeIn[]) : [];
  } catch {
    return [];
  }
}

export function enqueueGateTimeIn(payload: QueuedGateTimeIn["payload"]): QueuedGateTimeIn {
  const item: QueuedGateTimeIn = {
    clientRequestId: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
    payload,
  };
  const next = [...readOfflineQueue(), item];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return item;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const items = readOfflineQueue();
  if (items.length === 0) {
    return { synced: 0, remaining: 0 };
  }

  const remaining: QueuedGateTimeIn[] = [];
  let synced = 0;

  for (const item of items) {
    try {
      await sessionsApi.timeIn({
        ...item.payload,
        clientRequestId: item.clientRequestId,
      });
      synced++;
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
