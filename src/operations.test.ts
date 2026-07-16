import { afterEach, describe, expect, it, vi } from 'vitest';

import { listCustomers, listEvents, listInvoices, listSubscriptions, retrieveEvent } from './operations';
import { secretSchema } from './schemas';

const secrets = { site: 'acme-test', apiKey: 'test_chargebee_key' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' }
});

afterEach(() => vi.restoreAllMocks());

describe('schemas', () => {
  it('accepts a site name and rejects an arbitrary host', () => {
    expect(secretSchema.parse(secrets)).toEqual(secrets);
    expect(() => secretSchema.parse({ ...secrets, site: 'https://evil.example' })).toThrow(/site name/);
  });
});

describe('Chargebee operations', () => {
  it('constructs a customer list request with Basic auth and pagination', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({
      list: [{ customer: { id: 'customer_123', email: 'ada@example.com' } }],
      next_offset: 'cursor-2'
    }));

    await expect(listCustomers({ ...secrets, email: 'ada@example.com', limit: 2, offset: 'cursor-1' }))
      .resolves.toEqual({ success: true, items: [{ id: 'customer_123', email: 'ada@example.com' }], nextOffset: 'cursor-2' });

    const [url, init] = fetchMock.mock.calls[0]!;
    const parsedUrl = new URL(String(url));
    expect(parsedUrl.origin).toBe('https://acme-test.chargebee.com');
    expect(parsedUrl.pathname).toBe('/api/v2/customers');
    expect(parsedUrl.searchParams.get('email[is]')).toBe('ada@example.com');
    expect(parsedUrl.searchParams.get('limit')).toBe('2');
    expect(parsedUrl.searchParams.get('offset')).toBe('cursor-1');
    expect(init?.headers).toMatchObject({ Authorization: `Basic ${btoa('test_chargebee_key:')}`, Accept: 'application/json' });
    expect(init?.body).toBeUndefined();
  });

  it('constructs subscription, invoice, and event filters', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ list: [] }));
    await listSubscriptions({ ...secrets, customerId: 'customer_123', status: 'active', limit: 3 });
    await listInvoices({ ...secrets, customerId: 'customer_123', status: 'payment_due', limit: 4 });
    await listEvents({ ...secrets, eventType: 'invoice_generated', limit: 5 });

    const urls = fetchMock.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls[0]?.pathname).toBe('/api/v2/subscriptions');
    expect(urls[0]?.searchParams.get('customer_id[is]')).toBe('customer_123');
    expect(urls[0]?.searchParams.get('status[is]')).toBe('active');
    expect(urls[1]?.pathname).toBe('/api/v2/invoices');
    expect(urls[1]?.searchParams.get('status[is]')).toBe('payment_due');
    expect(urls[2]?.pathname).toBe('/api/v2/events');
    expect(urls[2]?.searchParams.get('event_type[is]')).toBe('invoice_generated');
  });

  it('retrieves an event and encodes its path segment', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({
      event: { id: 'ev_123', event_type: 'invoice_generated' }
    }));

    await expect(retrieveEvent({ ...secrets, eventId: 'ev/123' }))
      .resolves.toMatchObject({ success: true, event: { id: 'ev_123' } });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://acme-test.chargebee.com/api/v2/events/ev%2F123');
  });

  it('reports API errors, malformed lists, and invalid JSON', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({ message: 'No such site' }, 404))
      .mockResolvedValueOnce(json({ list: 'not-an-array' }))
      .mockResolvedValueOnce(new Response('not-json', { status: 502 }));

    await expect(listInvoices({ ...secrets, limit: 10 })).rejects.toThrow(/No such site/);
    await expect(listCustomers({ ...secrets, limit: 10 })).rejects.toThrow(/invalid list response/);
    await expect(retrieveEvent({ ...secrets, eventId: 'ev_123' })).rejects.toThrow(/Invalid JSON/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
