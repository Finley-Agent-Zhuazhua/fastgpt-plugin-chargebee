# Chargebee for FastGPT

FastGPT tool suite for reading Chargebee customers, subscriptions, invoices, and billing events through the Chargebee API v2.

## Tools

- **List Customers**: list customers, optionally matching an exact email.
- **List Subscriptions**: list subscriptions, optionally filtered by customer and status.
- **List Invoices**: list invoices, optionally filtered by customer and status.
- **List Events**: list Chargebee events, optionally filtered by event type.
- **Retrieve Event**: retrieve one event by its Chargebee event ID.

List tools return a bounded `items` array and Chargebee's opaque `nextOffset` cursor. Pass that cursor to the next call's `offset` input to continue pagination.

## Configuration

Configure these plugin secrets in FastGPT:

- `site`: the Chargebee site name, for example `acme-test` (not the full URL).
- `apiKey`: a Chargebee API key. It is sent only as HTTP Basic authentication and is never put in a URL, request body, output, or log.

The plugin uses the fixed origin `https://<site>.chargebee.com/api/v2` and does not accept arbitrary URLs.

## Example

List unpaid invoices for a customer:

```json
{
  "customerId": "customer_123",
  "status": "payment_due",
  "limit": 10
}
```

## Local verification

Requires Node.js 22+ and pnpm 10+:

```bash
pnpm install --frozen-lockfile
pnpm run type-check
pnpm test
pnpm run build
pnpm run check
pnpm run pack
```

Tests mock `fetch` and cover Basic authentication, query/path construction, Chargebee list response normalization, API errors, malformed JSON, and malformed list responses. No live Chargebee credential integration test is included.

## License

MIT
