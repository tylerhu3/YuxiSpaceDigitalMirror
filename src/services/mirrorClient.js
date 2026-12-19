import { INITIAL_SIMULATED_STATE } from '../data/mirrorCatalog.js';

/**
 * Builds the exact SigmaStar CarDV CGI URL used during live probing.
 */
export function buildCgiUrl(host, { action, property, value }) {
  const cleanHost = (host || '192.168.43.1').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const base = `http://${cleanHost}/cgi-bin/Config.cgi`;
  if (!action) return base;

  // Preserve literal wildcard '*' and standard CGI query encoding (SigmaStar CGI expects literal '*')
  const encProp = property
    ? encodeURIComponent(property).replace(/%2A/gi, '*')
    : '';
  let url = `${base}?action=${encodeURIComponent(action)}&property=${encProp}`;
  if (action === 'set' && value !== undefined) {
    url += `&value=${encodeURIComponent(String(value))}`;
  }
  return url;
}

/**
 * Parses raw plaintext output returned by http://192.168.43.1/cgi-bin/Config.cgi
 * Handles both clean browser responses and raw pasted probe logs (including chunk lengths / pipes).
 */
export function parseCgiResponse(rawText) {
  const properties = {};
  const notices = [];
  let statusCode = null;
  let statusMessage = null;

  if (!rawText || typeof rawText !== 'string') {
    return { ok: false, statusCode, statusMessage, properties, notices, raw: '' };
  }

  // Normalize line breaks; also allow pipe-delimited lines pasted from mirror_probe_results.txt
  const normalized = rawText.includes('\n') ? rawText : rawText.replace(/\s*\|\s*/g, '\n');
  const lines = normalized.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Ignore HTTP chunk-size markers (e.g. "504", "25", "4c", "1f", "0") when standalone hex
    if (/^[0-9a-fA-F]{1,4}$/.test(line)) {
      if (line === '0' && statusCode === null) {
        statusCode = '0';
      }
      continue;
    }

    if (line === 'OK') {
      statusMessage = 'OK';
      continue;
    }

    if (line.startsWith('Usage ')) {
      notices.push(line);
      continue;
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim();
      if (key && /^[A-Za-z0-9_.*-]+$/.test(key)) {
        properties[key] = val;
        continue;
      }
    }

    notices.push(line);
  }

  const ok = statusMessage === 'OK' || statusCode === '0' || Object.keys(properties).length > 0;
  return {
    ok,
    statusCode: statusCode ?? (ok ? '0' : null),
    statusMessage: statusMessage ?? (ok ? 'OK' : 'UNKNOWN'),
    properties,
    notices,
    raw: rawText,
  };
}

/**
 * Formats simulated properties in the exact wire format returned by the SigmaStar mirror CGI.
 */
function formatSimulatedResponse(entries, includeUsageNotice = false) {
  const lines = ['0', 'OK'];
  if (includeUsageNotice) {
    lines.push('Usage ./CGI_PROCESS.sh {no this parameter}');
  }
  for (const [k, v] of entries) {
    lines.push(`${k}=${v}`);
  }
  if (includeUsageNotice) {
    lines.push('0', 'OK');
  }
  return lines.join('\n') + '\n';
}

/**
 * In-memory simulator matching the real mirror's exact Config.cgi behavior
 * (including accepting arbitrary SET values verbatim and returning Menu/Operator/Preview on Camera.Menu.*).
 */
export class SimulatedMirror {
  constructor() {
    this.state = { ...INITIAL_SIMULATED_STATE };
  }

  reset() {
    this.state = { ...INITIAL_SIMULATED_STATE };
  }

  async execute({ action, property, value }) {
    // Small realistic LAN latency
    await new Promise((r) => setTimeout(r, 90));

    if (action === 'set') {
      this.state[property] = String(value);
      const raw = '0\nOK\n';
      return {
        ok: true,
        transport: 'simulator',
        corsBlocked: false,
        httpStatus: 200,
        raw,
        parsed: parseCgiResponse(raw),
      };
    }

    if (action === 'get') {
      if (property === '*') {
        const raw = `${'Camera.Menu.8567'}=${this.state['Camera.Menu.8567'] || ''}\n0\nOK\n`;
        return {
          ok: true,
          transport: 'simulator',
          corsBlocked: false,
          httpStatus: 200,
          raw,
          parsed: parseCgiResponse(raw),
        };
      }
      if (property === 'Camera.Menu.*') {
        const entries = Object.entries(this.state);
        const raw = formatSimulatedResponse(entries, true);
        return {
          ok: true,
          transport: 'simulator',
          corsBlocked: false,
          httpStatus: 200,
          raw,
          parsed: parseCgiResponse(raw),
        };
      }
      if (property.endsWith('.*')) {
        // Real mirror returns empty "0\nOK" for Operator.*, Net.*, UI.*, system.*, wireless.*
        const raw =
          property === 'Camera.Preview.*'
            ? '0\nOK\nUsage ./CGI_PROCESS.sh {no this parameter}\n0\nOK\n'
            : '0\nOK\n';
        return {
          ok: true,
          transport: 'simulator',
          corsBlocked: false,
          httpStatus: 200,
          raw,
          parsed: parseCgiResponse(raw),
        };
      }

      const val = Object.prototype.hasOwnProperty.call(this.state, property)
        ? this.state[property]
        : '';
      const raw = `0\nOK\n${property}=${val}\n`;
      return {
        ok: true,
        transport: 'simulator',
        corsBlocked: false,
        httpStatus: 200,
        raw,
        parsed: parseCgiResponse(raw),
      };
    }

    return {
      ok: false,
      transport: 'simulator',
      corsBlocked: false,
      httpStatus: 400,
      error: `Unsupported action: ${action}`,
      raw: '',
      parsed: parseCgiResponse(''),
    };
  }
}

export const simulatedMirror = new SimulatedMirror();

/**
 * Executes a live browser request directly from the frontend to the mirror (zero backend).
 *
 * Transport strategy:
 * 1. Always attempts standard fetch(url, { mode: 'cors' }) first. If the mirror sends CORS
 *    headers (or browser has CORS relaxed), full response text is parsed automatically.
 * 2. If fetch() fails with TypeError (typical browser CORS restriction on embedded devices):
 *    - Probes reachability with fetch(url, { mode: 'no-cors' }) (for SET this actually delivers
 *      and executes the command on the mirror!).
 *    - If no-cors resolves, we know the mirror IS reachable and received the request, and we
 *      flag corsBlocked=true so the UI displays the embedded live <iframe> response viewer.
 *    - If no-cors also rejects or times out, we report the mirror as unreachable (check Wi-Fi).
 */
export async function executeMirrorCommand({
  host,
  action,
  property,
  value,
  mode = 'live',
  timeoutMs = 5000,
}) {
  const url = buildCgiUrl(host, { action, property, value });
  const startedAt = performance.now();

  if (mode === 'simulator') {
    const res = await simulatedMirror.execute({ action, property, value });
    return {
      ...res,
      url,
      action,
      property,
      value,
      durationMs: Math.round(performance.now() - startedAt),
    };
  }

  // Live mode: try CORS fetch first
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const raw = await response.text();
    const parsed = parseCgiResponse(raw);
    return {
      ok: response.ok && parsed.ok,
      transport: 'fetch-cors',
      corsBlocked: false,
      reachable: true,
      httpStatus: response.status,
      url,
      action,
      property,
      value,
      raw,
      parsed,
      durationMs: Math.round(performance.now() - startedAt),
    };
  } catch (corsErr) {
    clearTimeout(timer);

    // If explicitly aborted by timeout, mirror did not respond
    if (corsErr?.name === 'AbortError') {
      return {
        ok: false,
        transport: 'timeout',
        corsBlocked: false,
        reachable: false,
        httpStatus: 0,
        url,
        action,
        property,
        value,
        raw: '',
        parsed: parseCgiResponse(''),
        error: `Timed out after ${timeoutMs / 1000}s waiting for ${host}. Make sure you are connected to Wi-Fi "${'YUXI SPACE_AP_d1fb58_3627'}".`,
        durationMs: Math.round(performance.now() - startedAt),
      };
    }

    // Standard fetch failed (often CORS policy or unreachable host).
    // Attempt no-cors delivery:
    // - For SET: delivers the CGI SET request to the mirror directly.
    // - For GET: confirms whether 192.168.43.1 is reachable on the network;
    //            the UI then loads the GET URL in the live iframe viewer.
    const ncController = new AbortController();
    const ncTimer = setTimeout(() => ncController.abort(), timeoutMs);
    try {
      await fetch(url, {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store',
        signal: ncController.signal,
      });
      clearTimeout(ncTimer);

      return {
        ok: true,
        transport: 'no-cors-opaque',
        corsBlocked: true,
        reachable: true,
        httpStatus: 0,
        url,
        action,
        property,
        value,
        raw: '',
        parsed: parseCgiResponse(''),
        notice:
          action === 'set'
            ? 'SET request delivered to mirror (opaque no-cors response). Use GET viewer below to verify.'
            : 'Mirror is reachable, but browser CORS blocked JS from reading the response body. View live output in the Mirror Response Frame below.',
        durationMs: Math.round(performance.now() - startedAt),
      };
    } catch (ncErr) {
      clearTimeout(ncTimer);
      const isTimeout = ncErr?.name === 'AbortError';
      return {
        ok: false,
        transport: 'unreachable',
        corsBlocked: false,
        reachable: false,
        httpStatus: 0,
        url,
        action,
        property,
        value,
        raw: '',
        parsed: parseCgiResponse(''),
        error: isTimeout
          ? `Connection to ${host} timed out. Verify Wi-Fi connection to YUXI SPACE_AP_d1fb58_3627.`
          : `Could not reach http://${host}. Check that you are connected to the mirror's Wi-Fi AP (or switch to Simulator mode to test offline).`,
        durationMs: Math.round(performance.now() - startedAt),
      };
    }
  }
}