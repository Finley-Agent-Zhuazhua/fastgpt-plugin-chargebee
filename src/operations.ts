import { ChargebeeClient } from './client';
import type {
  ListCustomersInput,
  ListEventsInput,
  ListInvoicesInput,
  ListSubscriptionsInput,
  RetrieveEventInput,
  Secrets
} from './schemas';

export async function listCustomers(input: ListCustomersInput & Secrets) {
  const result = await new ChargebeeClient(input.site, input.apiKey).listCustomers(input);
  return { success: true as const, items: result.items, nextOffset: result.nextOffset };
}

export async function listSubscriptions(input: ListSubscriptionsInput & Secrets) {
  const result = await new ChargebeeClient(input.site, input.apiKey).listSubscriptions(input);
  return { success: true as const, items: result.items, nextOffset: result.nextOffset };
}

export async function listInvoices(input: ListInvoicesInput & Secrets) {
  const result = await new ChargebeeClient(input.site, input.apiKey).listInvoices(input);
  return { success: true as const, items: result.items, nextOffset: result.nextOffset };
}

export async function listEvents(input: ListEventsInput & Secrets) {
  const result = await new ChargebeeClient(input.site, input.apiKey).listEvents(input);
  return { success: true as const, items: result.items, nextOffset: result.nextOffset };
}

export async function retrieveEvent(input: RetrieveEventInput & Secrets) {
  const event = await new ChargebeeClient(input.site, input.apiKey).retrieveEvent(input);
  return { success: true as const, event };
}
