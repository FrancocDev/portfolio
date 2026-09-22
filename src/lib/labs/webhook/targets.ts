/**
 * SSRF protections for the replay target (server-only).
 *
 * Only public HTTP(S) targets may be replayed: loopback, private, link-local,
 * metadata, and other special-use addresses are blocked, both as literals and
 * after DNS resolution.
 */

import { lookup } from "node:dns/promises";
import net from "node:net";

export type TargetCheck =
  | { ok: true; url: URL; address: string; family: 4 | 6 }
  | { ok: false; reason: string };

type SyntaxCheck = { ok: true; url: URL } | { ok: false; reason: string };

const BLOCKED_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home",
  ".corp",
];

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal"]);

function parseIpv4(address: string): number[] | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  const octets = parts.map(part => Number(part));
  if (
    octets.some(octet => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return null;
  }
  return octets;
}

export function isBlockedIpv4(address: string): boolean {
  const octets = parseIpv4(address);
  if (!octets) return true; // unparseable → refuse

  const [a, b, c] = octets;

  if (a === 0) return true; // "this network"
  if (a === 10) return true; // private
  if (a === 127) return true; // loopback
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local incl. cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 0 && c === 0) return true; // IETF protocol assignments
  if (a === 192 && b === 0 && c === 2) return true; // documentation
  if (a === 192 && b === 168) return true; // private
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // documentation
  if (a === 203 && b === 0 && c === 113) return true; // documentation
  if (a >= 224) return true; // multicast + reserved + broadcast

  return false;
}

export function isBlockedIpv6(address: string): boolean {
  const normalized = address.toLowerCase().split("%")[0];

  if (normalized === "::" || normalized === "::1") return true;

  const words = expandIpv6(normalized);
  if (!words) return true;

  // IPv4-mapped IPv6 can be written with a dotted tail or entirely in hex.
  if (words.slice(0, 5).every(word => word === 0) && words[5] === 0xffff) {
    const embedded = `${words[6] >> 8}.${words[6] & 255}.${words[7] >> 8}.${words[7] & 255}`;
    return isBlockedIpv4(embedded);
  }

  const [first, second] = words;
  // Permit only global unicast (2000::/3), then exclude reserved/documentation
  // allocations that are not globally routable destinations.
  if (first < 0x2000 || first > 0x3fff) return true;
  if (first === 0x2001 && second === 0x0db8) return true; // documentation
  if (first === 0x2001 && second <= 0x01ff) return true; // IETF special purpose
  if (first === 0x2002) return true; // 6to4 embeds an IPv4 destination
  if (first === 0x3fff && second < 0x1000) return true; // documentation
  return false;
}

function expandIpv6(input: string): number[] | null {
  const dotted = input.match(/(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  let value = input;
  if (dotted) {
    if (net.isIP(dotted) !== 4) return null;
    const [a, b, c, d] = dotted.split(".").map(Number);
    value = value.replace(
      dotted,
      `${((a! << 8) | b!).toString(16)}:${((c! << 8) | d!).toString(16)}`
    );
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (
    (halves.length === 1 && missing !== 0) ||
    (halves.length === 2 && missing < 1)
  )
    return null;
  const parts = [...left, ...Array(missing).fill("0"), ...right];
  if (parts.length !== 8 || parts.some(part => !/^[0-9a-f]{1,4}$/.test(part)))
    return null;
  return parts.map(part => Number.parseInt(part, 16));
}

export function isBlockedAddress(address: string): boolean {
  const version = net.isIP(address);
  if (version === 4) return isBlockedIpv4(address);
  if (version === 6) return isBlockedIpv6(address);
  return true;
}

/** Syntactic checks: scheme, credentials, literal hosts. No DNS. */
export function checkTargetSyntax(raw: string): SyntaxCheck {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: "Enter the URL you want to replay to." };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, reason: "That is not a valid URL." };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return {
      ok: false,
      reason: "Only http:// and https:// targets are allowed.",
    };
  }

  if (url.username || url.password) {
    return {
      ok: false,
      reason:
        "Credentials in the URL are not allowed. Send them as headers instead.",
    };
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) {
    return { ok: false, reason: "The URL has no hostname." };
  }

  if (
    BLOCKED_HOSTS.has(host) ||
    BLOCKED_HOST_SUFFIXES.some(suffix => host.endsWith(suffix))
  ) {
    return {
      ok: false,
      reason: "Localhost and internal hostnames are blocked to prevent SSRF.",
    };
  }

  if (net.isIP(host) !== 0 && isBlockedAddress(host)) {
    return {
      ok: false,
      reason:
        "Private, loopback, link-local, and metadata addresses are blocked.",
    };
  }

  return { ok: true, url };
}

/**
 * Full target check: syntax plus DNS resolution, refusing any name that
 * resolves to a blocked address.
 */
export async function checkTargetPublic(raw: string): Promise<TargetCheck> {
  const syntax = checkTargetSyntax(raw);
  if (!syntax.ok) return syntax;

  const host = syntax.url.hostname.replace(/^\[|\]$/g, "");

  const literalFamily = net.isIP(host);
  if (literalFamily !== 0) {
    return { ...syntax, address: host, family: literalFamily as 4 | 6 };
  }

  let addresses: { address: string; family: number }[];
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    return { ok: false, reason: "That hostname does not resolve." };
  }

  if (addresses.length === 0) {
    return { ok: false, reason: "That hostname does not resolve." };
  }

  const blocked = addresses.find(entry => isBlockedAddress(entry.address));
  if (blocked) {
    return {
      ok: false,
      reason: `${host} resolves to ${blocked.address}, which is a private or reserved address.`,
    };
  }

  const selected = addresses[0]!;
  return {
    ...syntax,
    address: selected.address,
    family: selected.family as 4 | 6,
  };
}
