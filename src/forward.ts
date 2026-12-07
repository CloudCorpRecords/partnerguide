/**
 * partnerguide core: a forwarding client for the hosted
 * MCP server at https://erppartnerfinder.com/api/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://erppartnerfinder.com/api/mcp
 * and may be replaced with the PARTNERGUIDE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `partnerguide error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://erppartnerfinder.com/api/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/erppartnerfinder-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Search the Odoo implementation partners in Germany, Austria and Switzerland, ranked by a published formula (tier, references, certified experts, retention). Filter by country, city, tier, app specialism or industry focus.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "country": {
          "type": "string",
          "enum": [
            "DE",
            "AT",
            "CH"
          ]
        },
        "city": {
          "description": "City name, e.g. München, Munich, Wien, Zürich",
          "type": "string"
        },
        "tier": {
          "type": "string",
          "enum": [
            "gold",
            "silver",
            "ready"
          ]
        },
        "app": {
          "description": "Odoo app the partner highlights as a specialism",
          "type": "string",
          "enum": [
            "accounting",
            "invoicing",
            "sales",
            "crm",
            "purchase",
            "inventory",
            "manufacturing",
            "plm",
            "quality",
            "maintenance",
            "project",
            "timesheets",
            "field_service",
            "helpdesk",
            "planning",
            "website",
            "ecommerce",
            "pos",
            "marketing",
            "email_marketing",
            "events",
            "appointments",
            "hr",
            "payroll",
            "recruitment",
            "expenses",
            "documents",
            "sign",
            "rental",
            "subscriptions",
            "fleet",
            "repair",
            "studio",
            "knowledge",
            "spreadsheet_bi"
          ]
        },
        "industry": {
          "description": "Industry the partner states as a focus",
          "type": "string",
          "enum": [
            "manufacturing",
            "wholesale_distribution",
            "retail_ecommerce",
            "construction_trades",
            "professional_services",
            "it_software",
            "logistics_transport",
            "food_beverage",
            "healthcare_pharma",
            "energy_utilities",
            "real_estate",
            "education",
            "nonprofit",
            "public_sector",
            "finance_insurance",
            "hospitality_tourism",
            "automotive",
            "agriculture",
            "media_marketing"
          ]
        },
        "query": {
          "description": "Text in the partner name or summary",
          "type": "string"
        },
        "limit": {
          "default": 10,
          "type": "integer",
          "minimum": 1,
          "maximum": 50
        }
      }
    },
    "name": "search_partners",
    "title": "Search Odoo partners"
  },
  {
    "description": "Full profile of one partner: odoo.com figures (tier, references by industry, certified experts, project sizes, retention) and facts from the partner's own website (services, specialisms, prices, AI-assisted delivery, hosting, languages).",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "slug": {
          "type": "string",
          "description": "Partner slug from search_partners"
        }
      },
      "required": [
        "slug"
      ]
    },
    "name": "get_partner",
    "title": "Get an Odoo partner profile"
  },
  {
    "description": "Rule-based shortlist (up to 5) for a buyer's project, with the reasons for each match — the same published matching rules as the questionnaire on erppartnerfinder.com. Read-only: nothing is sent to any partner. To let the buyer contact partners, call prepare_request.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "country": {
          "type": "string",
          "enum": [
            "DE",
            "AT",
            "CH",
            "other"
          ]
        },
        "industry": {
          "type": "string",
          "enum": [
            "other",
            "manufacturing",
            "wholesale_distribution",
            "retail_ecommerce",
            "construction_trades",
            "professional_services",
            "it_software",
            "logistics_transport",
            "food_beverage",
            "healthcare_pharma",
            "energy_utilities",
            "real_estate",
            "education",
            "nonprofit",
            "public_sector",
            "finance_insurance",
            "hospitality_tourism",
            "automotive",
            "agriculture",
            "media_marketing"
          ]
        },
        "employees": {
          "type": "string",
          "enum": [
            "1-10",
            "11-50",
            "51-200",
            "201-500",
            "500+"
          ]
        },
        "users": {
          "type": "string",
          "enum": [
            "1-5",
            "6-20",
            "21-50",
            "51-200",
            "200+"
          ],
          "description": "Planned Odoo users"
        },
        "situation": {
          "type": "string",
          "enum": [
            "new",
            "switch",
            "rescue",
            "upgrade"
          ]
        },
        "apps": {
          "default": [],
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "accounting",
              "invoicing",
              "sales",
              "crm",
              "purchase",
              "inventory",
              "manufacturing",
              "plm",
              "quality",
              "maintenance",
              "project",
              "timesheets",
              "field_service",
              "helpdesk",
              "planning",
              "website",
              "ecommerce",
              "pos",
              "marketing",
              "email_marketing",
              "events",
              "appointments",
              "hr",
              "payroll",
              "recruitment",
              "expenses",
              "documents",
              "sign",
              "rental",
              "subscriptions",
              "fleet",
              "repair",
              "studio",
              "knowledge",
              "spreadsheet_bi"
            ]
          }
        },
        "languages": {
          "default": [
            "de"
          ],
          "minItems": 1,
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "de",
              "en",
              "fr",
              "it"
            ]
          }
        },
        "ai_assisted_delivery": {
          "default": "none",
          "type": "string",
          "enum": [
            "important",
            "nice",
            "none"
          ]
        }
      },
      "required": [
        "country",
        "industry",
        "employees",
        "users",
        "situation"
      ]
    },
    "name": "match_partners",
    "title": "Match partners to a project"
  },
  {
    "description": "Saves the buyer's project answers (no personal data) and returns a link to erppartnerfinder.com where the buyer reviews the answers, adds their own contact details, confirms their email and chooses which partners receive the request. Nothing is sent to partners and no email is sent by this tool. Give the link to the buyer; it is valid for 30 days. Optionally name one partner the buyer asked about (it is then always shown and preselected).",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "language": {
          "default": "en",
          "description": "Language of the page the buyer will see",
          "type": "string",
          "enum": [
            "de",
            "en",
            "fr",
            "it"
          ]
        },
        "country": {
          "type": "string",
          "enum": [
            "DE",
            "AT",
            "CH",
            "other"
          ]
        },
        "industry": {
          "type": "string",
          "enum": [
            "other",
            "manufacturing",
            "wholesale_distribution",
            "retail_ecommerce",
            "construction_trades",
            "professional_services",
            "it_software",
            "logistics_transport",
            "food_beverage",
            "healthcare_pharma",
            "energy_utilities",
            "real_estate",
            "education",
            "nonprofit",
            "public_sector",
            "finance_insurance",
            "hospitality_tourism",
            "automotive",
            "agriculture",
            "media_marketing"
          ]
        },
        "employees": {
          "type": "string",
          "enum": [
            "1-10",
            "11-50",
            "51-200",
            "201-500",
            "500+"
          ]
        },
        "users": {
          "type": "string",
          "enum": [
            "1-5",
            "6-20",
            "21-50",
            "51-200",
            "200+"
          ],
          "description": "Planned Odoo users"
        },
        "situation": {
          "type": "string",
          "enum": [
            "new",
            "switch",
            "rescue",
            "upgrade"
          ]
        },
        "apps": {
          "default": [],
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "accounting",
              "invoicing",
              "sales",
              "crm",
              "purchase",
              "inventory",
              "manufacturing",
              "plm",
              "quality",
              "maintenance",
              "project",
              "timesheets",
              "field_service",
              "helpdesk",
              "planning",
              "website",
              "ecommerce",
              "pos",
              "marketing",
              "email_marketing",
              "events",
              "appointments",
              "hr",
              "payroll",
              "recruitment",
              "expenses",
              "documents",
              "sign",
              "rental",
              "subscriptions",
              "fleet",
              "repair",
              "studio",
              "knowledge",
              "spreadsheet_bi"
            ]
          }
        },
        "languages": {
          "default": [
            "de"
          ],
          "minItems": 1,
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "de",
              "en",
              "fr",
              "it"
            ]
          }
        },
        "ai_assisted_delivery": {
          "type": "string",
          "enum": [
            "important",
            "nice",
            "none"
          ]
        },
        "timeline": {
          "type": "string",
          "enum": [
            "asap",
            "3m",
            "6m",
            "later"
          ]
        },
        "partner_slug": {
          "description": "A partner the buyer specifically wants to contact (slug from search_partners)",
          "type": "string"
        }
      },
      "required": [
        "country",
        "industry",
        "employees",
        "users",
        "situation"
      ]
    },
    "name": "prepare_request",
    "title": "Prepare a partner request for the buyer"
  },
  {
    "description": "Aggregate figures: partners per country and tier, medians per tier, pricing transparency, AI-assisted delivery, cities and app specialisms with the most partners.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {}
    },
    "name": "directory_stats",
    "title": "Odoo partner statistics for DACH"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `partnerguide error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class PartnerguideClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).PARTNERGUIDE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "partnerguide", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): PartnerguideClient {
  return new PartnerguideClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new PartnerguideClient(deps).callTool(name, args);
}
