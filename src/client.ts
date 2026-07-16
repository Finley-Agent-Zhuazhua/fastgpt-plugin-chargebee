import type {
  ListCustomersInput,
  ListEventsInput,
  ListInvoicesInput,
  ListSubscriptionsInput,
  RetrieveEventInput
} from './schemas';

export type ChargebeeObject = Record<string, unknown>;
export type ChargebeeList = { items: ChargebeeObject[]; nextOffset: string | null };

export class ChargebeeClient {
  constructor(
    private readonly site: string,
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch
  ) {
    if (!site.trim()) throw new Error('Chargebee site secret is required');
    if (!apiKey.trim()) throw new Error('Chargebee apiKey secret is required');
  }

  listCustomers(input: ListCustomersInput) {
    return this.requestList('/customers', compact({ 'email[is]': input.email, limit: String(input.limit), offset: input.offset }));
  }

  listSubscriptions(input: ListSubscriptionsInput) {
    return this.requestList('/subscriptions', compact({
      'customer_id[is]': input.customerId,
      'status[is]': input.status,
      limit: String(input.limit),
      offset: input.offset
    }));
  }

  listInvoices(input: ListInvoicesInput) {
    return this.requestList('/invoices', compact({
      'customer_id[is]': input.customerId,
      'status[is]': input.status,
      limit: String(input.limit),
      offset: input.offset
    }));
  }

  listEvents(input: ListEventsInput) {
    return this.requestList('/events', compact({
      'event_type[is]': input.eventType,
      limit: String(input.limit),
      offset: input.offset
    }));
  }

  async retrieveEvent(input: RetrieveEventInput) {
    const payload = asObject(await this.request('GET', `/events/${encodeURIComponent(input.eventId)}`), 'event response');
    return unwrap(payload, 'event');
  }

  private async requestList(path: string, fields: Record<string, string>): Promise<ChargebeeList> {
    const payload = asObject(await this.request('GET', path, fields), 'list response');
    if (!Array.isArray(payload.list)) throw new Error(`Chargebee ${path} returned an invalid list response`);
    return {
      items: payload.list.map((item) => unwrap(asObject(item, 'list item'))),
      nextOffset: typeof payload.next_offset === 'string' ? payload.next_offset : null
    };
  }

  private async request(method: 'GET', path: string, fields: Record<string, string> = {}) {
    const url = new URL(path.replace(/^\/+/, ''), `https://${this.site}.chargebee.com/api/v2/`);
    url.search = new URLSearchParams(fields).toString();
    const response = await this.fetchFn(url, {
      method,
      headers: {
        Authorization: `Basic ${btoa(`${this.apiKey}:`)}`,
        Accept: 'application/json'
      }
    });
    const payload = await parseJson(response, path);
    if (!response.ok) throw new Error(`Chargebee ${method} ${path} failed: ${errorMessage(payload, response.statusText)}`);
    return payload;
  }
}

function compact(values: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
}

function asObject(value: unknown, kind: string): ChargebeeObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Chargebee ${kind} must be an object`);
  return value as ChargebeeObject;
}

function unwrap(value: ChargebeeObject, preferredKey?: string): ChargebeeObject {
  if (preferredKey && isObject(value[preferredKey])) return value[preferredKey] as ChargebeeObject;
  const entries = Object.entries(value);
  if (entries.length === 1 && isObject(entries[0]?.[1])) return entries[0][1] as ChargebeeObject;
  return value;
}

function isObject(value: unknown): value is ChargebeeObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

async function parseJson(response: Response, path: string): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`Invalid JSON from Chargebee ${path}`);
  }
}

function errorMessage(value: unknown, fallback: string): string {
  if (isObject(value)) {
    for (const key of ['message', 'api_error_msg', 'api_error_code']) {
      if (typeof value[key] === 'string' && value[key]) return value[key] as string;
    }
  }
  return fallback || 'Unknown Chargebee API error';
}
