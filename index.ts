import { createToolHandler, defineToolSet } from '@fastgpt-plugin/sdk-factory';

import { listCustomers, listEvents, listInvoices, listSubscriptions, retrieveEvent } from './src/operations';
import {
  customersOutputSchema,
  eventsOutputSchema,
  eventOutputSchema,
  invoicesOutputSchema,
  listCustomersInputSchema,
  listEventsInputSchema,
  listInvoicesInputSchema,
  listSubscriptionsInputSchema,
  retrieveEventInputSchema,
  secretSchema,
  subscriptionsOutputSchema,
  type Secrets
} from './src/schemas';

function requireSecrets(value: Secrets | undefined): Secrets {
  const parsed = secretSchema.safeParse(value);
  if (!parsed.success) throw new Error('Chargebee site and apiKey secrets are required');
  return parsed.data;
}

const customersHandler = createToolHandler({
  inputSchema: listCustomersInputSchema,
  outputSchema: customersOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listCustomers({ ...input, ...requireSecrets(ctx.secrets) })
});
const subscriptionsHandler = createToolHandler({
  inputSchema: listSubscriptionsInputSchema,
  outputSchema: subscriptionsOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listSubscriptions({ ...input, ...requireSecrets(ctx.secrets) })
});
const invoicesHandler = createToolHandler({
  inputSchema: listInvoicesInputSchema,
  outputSchema: invoicesOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listInvoices({ ...input, ...requireSecrets(ctx.secrets) })
});
const eventsHandler = createToolHandler({
  inputSchema: listEventsInputSchema,
  outputSchema: eventsOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listEvents({ ...input, ...requireSecrets(ctx.secrets) })
});
const retrieveEventHandler = createToolHandler({
  inputSchema: retrieveEventInputSchema,
  outputSchema: eventOutputSchema,
  secretSchema,
  handler: async (input, ctx) => retrieveEvent({ ...input, ...requireSecrets(ctx.secrets) })
});

export default defineToolSet({
  manifest: {
    pluginId: 'chargebee',
    name: { en: 'Chargebee', 'zh-CN': 'Chargebee' },
    description: {
      en: 'Read Chargebee customers, subscriptions, invoices, and billing events.',
      'zh-CN': '读取 Chargebee 客户、订阅、发票和计费事件。'
    },
    version: '0.1.0',
    versionDescription: {
      en: 'Initial Chargebee read-only billing tool suite.',
      'zh-CN': '初始版本，提供只读的 Chargebee 计费工具集。'
    },
    toolDescription: 'Query Chargebee API v2 billing resources with bounded pagination.',
    tutorialUrl: 'https://apidocs.chargebee.com/docs/api/',
    tags: ['tools', 'finance'],
    permission: []
  },
  secretSchema,
  children: [
    {
      id: 'listCustomers',
      name: { en: 'List Customers', 'zh-CN': '查询客户' },
      description: { en: 'List Chargebee customers.', 'zh-CN': '查询 Chargebee 客户。' },
      handler: customersHandler
    },
    {
      id: 'listSubscriptions',
      name: { en: 'List Subscriptions', 'zh-CN': '查询订阅' },
      description: { en: 'List Chargebee subscriptions with optional customer and status filters.', 'zh-CN': '按客户和状态筛选 Chargebee 订阅。' },
      handler: subscriptionsHandler
    },
    {
      id: 'listInvoices',
      name: { en: 'List Invoices', 'zh-CN': '查询发票' },
      description: { en: 'List Chargebee invoices with optional customer and status filters.', 'zh-CN': '按客户和状态筛选 Chargebee 发票。' },
      handler: invoicesHandler
    },
    {
      id: 'listEvents',
      name: { en: 'List Events', 'zh-CN': '查询事件' },
      description: { en: 'List Chargebee billing events.', 'zh-CN': '查询 Chargebee 计费事件。' },
      handler: eventsHandler
    },
    {
      id: 'retrieveEvent',
      name: { en: 'Retrieve Event', 'zh-CN': '读取事件' },
      description: { en: 'Retrieve one Chargebee event by ID.', 'zh-CN': '按 ID 读取单个 Chargebee 事件。' },
      handler: retrieveEventHandler
    }
  ]
});
