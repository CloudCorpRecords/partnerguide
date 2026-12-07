# partnerguide

Odoo partner directory for DACH: search, profiles, rule-based shortlist, request prep, stats. partnerguide is a local forwarding client for the hosted MCP service at erppartnerfinder.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`search_partners`** — Search the Odoo implementation partners in Germany, Austria and Switzerland, ranked by a published formula (tier, references, certified experts, retention).
- **`get_partner`** — Full profile of one partner: odoo.com figures (tier, references by industry, certified experts, project sizes, retention) and facts from the partner's own website (services, specialisms, prices, AI-assisted delivery, hosting, languages). Required: `slug`.
- **`match_partners`** — Rule-based shortlist (up to 5) for a buyer's project, with the reasons for each match — the same published matching rules as the questionnaire on erppartnerfinder.com. Required: `country`, `industry`, `employees`, `users`, `situation`.
- **`prepare_request`** — Saves the buyer's project answers (no personal data) and returns a link to erppartnerfinder.com where the buyer reviews the answers, adds their own contact details, confirms their email and chooses which partners receive the request. Required: `country`, `industry`, `employees`, `users`, `situation`.
- **`directory_stats`** — Aggregate figures: partners per country and tier, medians per tier, pricing transparency, AI-assisted delivery, cities and app specialisms with the most partners.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/partnerguide mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "partnerguide": {
      "command": "npx",
      "args": ["-y", "@reneturcios/partnerguide", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/partnerguide
docker run --rm ghcr.io/cloudcorprecords/partnerguide search_partners '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
partnerguide search_partners '{}'
partnerguide get_partner '{"slug":"example-slug"}'
partnerguide --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `PARTNERGUIDE_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://erppartnerfinder.com/api/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so partnerguide sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `partnerguide error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 5 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
