import type { InputSchemaMetaType, OutputSchemaMetaType, SecretSchemaMetaType } from '@fastgpt-plugin/sdk-factory';
import z from 'zod';

const text = (title: string, description: string, max = 2048) =>
  z.string().min(1).max(max).meta({ title, description, toolDescription: description } satisfies InputSchemaMetaType);
const optionalText = (title: string, description: string, max = 2048) => text(title, description, max).optional();
const limit = z.number().int().min(1).max(100).default(10).meta({
  title: 'Limit',
  description: 'Maximum number of records to return (1-100).',
  toolDescription: 'Maximum records to return.'
} satisfies InputSchemaMetaType);
const offset = optionalText('Offset', 'Chargebee pagination cursor returned as nextOffset.', 1024);

export const secretSchema = z.object({
  site: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,62}$/, 'must be a Chargebee site name').meta({
    title: 'Chargebee Site',
    description: 'Chargebee site name without https:// or .chargebee.com.',
    isSecret: false
  } satisfies SecretSchemaMetaType),
  apiKey: z.string().min(1, 'apiKey is required').max(512).meta({
    title: 'Chargebee API Key',
    description: 'Chargebee API key used for HTTP Basic authentication.',
    isSecret: true
  } satisfies SecretSchemaMetaType)
});

export const listCustomersInputSchema = z.object({
  email: optionalText('Email', 'Only return customers with this exact email address.', 320),
  limit,
  offset
});
export const listSubscriptionsInputSchema = z.object({
  customerId: optionalText('Customer ID', 'Only return subscriptions for this Chargebee customer.', 128),
  status: optionalText('Status', 'Optional Chargebee subscription status filter.', 64),
  limit,
  offset
});
export const listInvoicesInputSchema = z.object({
  customerId: optionalText('Customer ID', 'Only return invoices for this Chargebee customer.', 128),
  status: optionalText('Status', 'Optional Chargebee invoice status filter.', 64),
  limit,
  offset
});
export const listEventsInputSchema = z.object({
  eventType: optionalText('Event Type', 'Optional exact Chargebee event type filter.', 128),
  limit,
  offset
});
export const retrieveEventInputSchema = z.object({
  eventId: text('Event ID', 'Chargebee event ID to retrieve.', 256)
});

const success = z.literal(true).meta({ title: 'Success' } satisfies OutputSchemaMetaType);
const resource = z.record(z.string(), z.unknown());
const listOutput = z.object({
  success,
  items: z.array(resource),
  nextOffset: z.string().nullable()
});

export const customersOutputSchema = listOutput;
export const subscriptionsOutputSchema = listOutput;
export const invoicesOutputSchema = listOutput;
export const eventsOutputSchema = listOutput;
export const eventOutputSchema = z.object({ success, event: resource });

export type Secrets = z.output<typeof secretSchema>;
export type ListCustomersInput = z.output<typeof listCustomersInputSchema>;
export type ListSubscriptionsInput = z.output<typeof listSubscriptionsInputSchema>;
export type ListInvoicesInput = z.output<typeof listInvoicesInputSchema>;
export type ListEventsInput = z.output<typeof listEventsInputSchema>;
export type RetrieveEventInput = z.output<typeof retrieveEventInputSchema>;
