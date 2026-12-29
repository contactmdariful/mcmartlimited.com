// Device identifiers.
//
// Two values are exposed:
//   • getDeviceId()         → legacy stable UUID (kept for historical blocks
//                             and existing analytics/attribution).
//   • getDeviceFingerprint()→ hash of userAgent + screen + timezone + language
//                             + canvas rendering. Stable per device/browser
//                             profile, harder to reset than the localStorage
//                             UUID. Best-effort; not identity-grade.

const DEVICE_ID_KEY = 'mf_device_id';
const DEVICE_FP_KEY = 'mf_device_fp';

export function getDeviceId(): string {
  try {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  } catch {
    // Fallback for private browsing or disabled localStorage
    return crypto.randomUUID();
  }
}

function canvasFingerprint(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 40;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f60';
    ctx.fillRect(10, 10, 100, 20);
    ctx.fillStyle = '#069';
    ctx.font = "14px 'Arial'";
    ctx.fillText('mc-mart-fp', 12, 24);
    ctx.strokeStyle = 'rgba(102,204,0,0.7)';
    ctx.strokeText('mc-mart-fp', 12, 24);
    return canvas.toDataURL();
  } catch {
    return '';
  }
}

async function sha256Hex(input: string): Promise<string> {
  try {
    const buf = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    // Very old browsers: fall back to a cheap non-crypto hash. Still stable.
    let h = 0;
    for (let i = 0; i < input.length; i++) {
      h = (h << 5) - h + input.charCodeAt(i);
      h |= 0;
    }
    return `fnv_${(h >>> 0).toString(16)}`;
  }
}

let cachedFp: string | null = null;

export async function getDeviceFingerprint(): Promise<string> {
  if (cachedFp) return cachedFp;
  try {
    const cached = localStorage.getItem(DEVICE_FP_KEY);
    if (cached) {
      cachedFp = cached;
      return cached;
    }
  } catch { /* ignore */ }

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return '';
  }

  const parts = [
    navigator.userAgent || '',
    navigator.language || '',
    (navigator.languages || []).join(','),
    `${screen.width}x${screen.height}x${screen.colorDepth}`,
    String(new Date().getTimezoneOffset()),
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    String((navigator as any).hardwareConcurrency ?? ''),
    String((navigator as any).deviceMemory ?? ''),
    canvasFingerprint(),
  ];
  const hash = await sha256Hex(parts.join('|'));
  cachedFp = hash;
  try {
    localStorage.setItem(DEVICE_FP_KEY, hash);
  } catch { /* ignore */ }
  return hash;
}
