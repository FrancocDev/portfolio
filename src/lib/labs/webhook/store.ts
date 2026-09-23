/**
 * Ephemeral listener + delivery store (server-only).
 *
 * Uses in-memory storage for local development, and Upstash Redis (the same
 * credentials used by the shared rate limiter) when configured, so listeners
 * survive serverless instance boundaries on Vercel.
 */

import { randomBytes, randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { WEBHOOK_LIMITS } from "./config";
import type { Delivery, ListenerState } from "./types";

const KEY_PREFIX = "labs:webhook:listener:";
const LISTENER_ID_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;
const REDIS_REQUEST_TIMEOUT_MS = 2_000;
const APPEND_DELIVERY_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return nil end
local listener = cjson.decode(raw)
local now = tonumber(ARGV[1])
if tonumber(listener.expiresAt) <= now then return nil end
local deliveries = listener.deliveries or {}
local last = deliveries[#deliveries]
local delivery = cjson.decode(ARGV[2])
delivery.order = (last and tonumber(last.order) or 0) + 1
table.insert(deliveries, delivery)
while #deliveries > tonumber(ARGV[3]) do table.remove(deliveries, 1) end
listener.deliveries = deliveries
local ttl = math.max(1, math.ceil((tonumber(listener.expiresAt) - now) / 1000))
redis.call('SET', KEYS[1], cjson.encode(listener), 'EX', ttl)
return cjson.encode(delivery)
`;

const PATCH_DELIVERY_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local listener = cjson.decode(raw)
local now = tonumber(ARGV[1])
if tonumber(listener.expiresAt) <= now then return 0 end
local found = false
for _, delivery in ipairs(listener.deliveries or {}) do
  if delivery.id == ARGV[2] then
    delivery.listenerResponse = cjson.decode(ARGV[3])
    found = true
    break
  end
end
if not found then return 0 end
local ttl = math.max(1, math.ceil((tonumber(listener.expiresAt) - now) / 1000))
redis.call('SET', KEYS[1], cjson.encode(listener), 'EX', ttl)
return 1
`;

export function isValidListenerId(id: string | undefined): id is string {
  return typeof id === "string" && LISTENER_ID_PATTERN.test(id);
}

export function newListenerId(): string {
  return randomBytes(24).toString("base64url");
}

export function newDeliveryId(): string {
  return randomUUID();
}

let redisClient: Redis | null | undefined;

export class WebhookStoreUnavailableError extends Error {
  constructor() {
    super("Shared webhook storage could not be reached.");
    this.name = "WebhookStoreUnavailableError";
  }
}

async function redisRequest<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch {
    throw new WebhookStoreUnavailableError();
  }
}

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redisClient =
    url && token
      ? new Redis({
          url,
          token,
          retry: { retries: 0 },
          signal: () => AbortSignal.timeout(REDIS_REQUEST_TIMEOUT_MS),
        })
      : null;
  return redisClient;
}

export function webhookStoreAvailable(): boolean {
  return getRedis() !== null || process.env.VERCEL !== "1";
}

/** Test seam: force in-memory storage regardless of environment. */
export function resetWebhookStore(): void {
  redisClient = undefined;
  memoryStore.clear();
}

const memoryStore = new Map<string, ListenerState>();

function isExpired(listener: ListenerState): boolean {
  return Date.now() >= listener.expiresAt;
}

function remainingTtlSeconds(listener: ListenerState): number {
  return Math.max(1, Math.ceil((listener.expiresAt - Date.now()) / 1000));
}

async function read(key: string): Promise<ListenerState | null> {
  const redis = getRedis();

  if (redis) {
    const raw = await redisRequest(() => redis.get<string>(key));
    if (!raw) return null;
    const parsed =
      typeof raw === "string" ? (JSON.parse(raw) as ListenerState) : raw;
    return isExpired(parsed) ? null : parsed;
  }

  if (process.env.VERCEL === "1")
    throw new Error("Webhook store requires Upstash on Vercel.");

  const listener = memoryStore.get(key);
  if (!listener) return null;
  if (isExpired(listener)) {
    memoryStore.delete(key);
    return null;
  }
  return listener;
}

async function write(listener: ListenerState): Promise<void> {
  const key = `${KEY_PREFIX}${listener.id}`;
  const redis = getRedis();
  if (redis) {
    await redisRequest(() =>
      redis.set(key, JSON.stringify(listener), {
        ex: remainingTtlSeconds(listener),
      })
    );
    return;
  }
  if (process.env.VERCEL === "1")
    throw new Error("Webhook store requires Upstash on Vercel.");
  memoryStore.set(key, listener);
}

export async function createListener(): Promise<ListenerState> {
  const now = Date.now();
  const listener: ListenerState = {
    id: newListenerId(),
    createdAt: now,
    expiresAt: now + WEBHOOK_LIMITS.listenerTtlMs,
    deliveries: [],
  };
  await write(listener);
  return listener;
}

export async function getListener(id: string): Promise<ListenerState | null> {
  if (!isValidListenerId(id)) return null;
  return read(`${KEY_PREFIX}${id}`);
}

/**
 * Append a delivery, dropping the oldest beyond the retention cap.
 * Returns null when the listener no longer exists.
 */
export async function appendDelivery(
  id: string,
  entry: Omit<Delivery, "id" | "order">
): Promise<Delivery | null> {
  const redis = getRedis();
  if (redis) {
    const now = Date.now();
    const key = `${KEY_PREFIX}${id}`;
    const delivery = {
      ...entry,
      id: newDeliveryId(),
      order: 0,
    };
    const result = await redisRequest(() =>
      redis
        .createScript<string | null>(APPEND_DELIVERY_SCRIPT)
        .eval(
          [key],
          [
            String(now),
            JSON.stringify(delivery),
            String(WEBHOOK_LIMITS.maxDeliveries),
          ]
        )
    );
    return result ? (JSON.parse(result) as Delivery) : null;
  }

  const listener = await getListener(id);
  if (!listener) return null;

  const lastOrder = listener.deliveries.at(-1)?.order ?? 0;
  const delivery: Delivery = {
    ...entry,
    id: newDeliveryId(),
    order: lastOrder + 1,
  };
  listener.deliveries = [...listener.deliveries, delivery].slice(
    -WEBHOOK_LIMITS.maxDeliveries
  );

  await write(listener);
  return delivery;
}

/**
 * Replace the listener-response metadata on a stored delivery (used by the
 * receiver to report what the provider got back).
 */
export async function patchDelivery(
  id: string,
  deliveryId: string,
  meta: Delivery["listenerResponse"]
): Promise<boolean> {
  const redis = getRedis();
  if (redis) {
    const result = await redisRequest(() =>
      redis
        .createScript<number>(PATCH_DELIVERY_SCRIPT)
        .eval(
          [`${KEY_PREFIX}${id}`],
          [String(Date.now()), deliveryId, JSON.stringify(meta)]
        )
    );
    return Number(result) === 1;
  }

  const listener = await getListener(id);
  if (!listener) return false;

  const index = listener.deliveries.findIndex(entry => entry.id === deliveryId);
  if (index === -1) return false;

  listener.deliveries = [...listener.deliveries];
  listener.deliveries[index] = {
    ...listener.deliveries[index],
    listenerResponse: meta,
  };
  await write(listener);
  return true;
}

export async function deleteListener(id: string): Promise<boolean> {
  if (!isValidListenerId(id)) return false;
  const key = `${KEY_PREFIX}${id}`;
  const existed = memoryStore.delete(key);

  const redis = getRedis();
  if (redis) {
    await redisRequest(() => redis.del(key));
    return true;
  }

  if (process.env.VERCEL === "1")
    throw new Error("Webhook store requires Upstash on Vercel.");

  return existed;
}
