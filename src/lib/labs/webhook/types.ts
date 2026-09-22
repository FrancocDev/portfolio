/** Browser-safe data shapes for the Webhook Replay Lab. */

export interface DeliveryResponseMeta {
  status: number;
  statusText: string;
  contentType: string | null;
  /** Response body returned by the listener to the provider. */
  body: string;
  /** Listener processing time, measured server-side. */
  latencyMs: number;
}

export interface Delivery {
  id: string;
  /** Monotonic delivery order within the listener. */
  order: number;
  receivedAt: number;
  method: string;
  path: string;
  query: string;
  /** Request headers with common secrets redacted at capture time. */
  headers: Record<string, string>;
  body: string;
  bodyBytes: number;
  bodyTruncated: boolean;
  listenerResponse: DeliveryResponseMeta;
}

export interface ListenerState {
  id: string;
  createdAt: number;
  expiresAt: number;
  deliveries: Delivery[];
}

export interface ListenerView extends ListenerState {
  /** Absolute URL a provider should be pointed at. */
  receiveUrl: string;
}

export interface ReplayResponseView {
  targetUrl: string;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  bodyTruncated: boolean;
  latencyMs: number;
}
