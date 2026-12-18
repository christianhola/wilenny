import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-calendar';
const CALENDAR_BASE_URL = 'https://www.googleapis.com/calendar/v3';
const DEFAULT_CALENDAR_ID = 'primary';

const encodeCalendarPath = (calendarId?: string): string =>
  encodeURIComponent(calendarId ?? DEFAULT_CALENDAR_ID);

@Injectable()
export class GoogleCalendarApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    const ctx = (context: ConnectorToolContext) => ({
      appId: APP_ID,
      workspaceId: context.workspaceId,
      userId: context.userId,
    });

    return [
      {
        name: 'calendar_list_events',
        description: 'List events from a Google Calendar (default: primary). Supports time range and text query.',
        inputSchema: z.object({
          calendarId: z.string().optional().describe('Calendar id, default "primary"'),
          timeMin: z.string().optional().describe('RFC3339 lower bound, e.g. 2026-01-01T00:00:00Z'),
          timeMax: z.string().optional().describe('RFC3339 upper bound'),
          maxResults: z.number().int().min(1).max(250).optional(),
          query: z.string().optional().describe('Free text search'),
        }),
        execute: async (args, context) => {
          const { calendarId, timeMin, timeMax, maxResults, query } = args as {
            calendarId?: string;
            timeMin?: string;
            timeMax?: string;
            maxResults?: number;
            query?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CALENDAR_BASE_URL}/calendars/${encodeCalendarPath(calendarId)}/events`,
            params: {
              timeMin,
              timeMax,
              maxResults,
              q: query,
              singleEvents: true,
              orderBy: 'startTime',
            },
          });
        },
      },
      {
        name: 'calendar_get_event',
        description: 'Get one Google Calendar event by id.',
        inputSchema: z.object({
          eventId: z.string(),
          calendarId: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { eventId, calendarId } = args as { eventId: string; calendarId?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${CALENDAR_BASE_URL}/calendars/${encodeCalendarPath(calendarId)}/events/${encodeURIComponent(eventId)}`,
          });
        },
      },
      {
        name: 'calendar_create_event',
        description: 'Create a Google Calendar event. Requires explicit user approval.',
        inputSchema: z.object({
          summary: z.string(),
          start: z.string().describe('RFC3339 start date-time, e.g. 2026-01-01T10:00:00-05:00'),
          end: z.string().describe('RFC3339 end date-time'),
          description: z.string().optional(),
          location: z.string().optional(),
          attendees: z.array(z.string()).optional().describe('Attendee email addresses'),
          calendarId: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { summary, start, end, description, location, attendees, calendarId } = args as {
            summary: string;
            start: string;
            end: string;
            description?: string;
            location?: string;
            attendees?: string[];
            calendarId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${CALENDAR_BASE_URL}/calendars/${encodeCalendarPath(calendarId)}/events`,
            data: {
              summary,
              description,
              location,
              start: { dateTime: start },
              end: { dateTime: end },
              attendees: attendees?.map((email) => ({ email })),
            },
          });
        },
      },
      {
        name: 'calendar_update_event',
        description: 'Update fields of a Google Calendar event. Requires explicit user approval.',
        inputSchema: z.object({
          eventId: z.string(),
          summary: z.string().optional(),
          start: z.string().optional(),
          end: z.string().optional(),
          description: z.string().optional(),
          location: z.string().optional(),
          calendarId: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { eventId, summary, start, end, description, location, calendarId } = args as {
            eventId: string;
            summary?: string;
            start?: string;
            end?: string;
            description?: string;
            location?: string;
            calendarId?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'PATCH',
            url: `${CALENDAR_BASE_URL}/calendars/${encodeCalendarPath(calendarId)}/events/${encodeURIComponent(eventId)}`,
            data: {
              ...(summary !== undefined && { summary }),
              ...(description !== undefined && { description }),
              ...(location !== undefined && { location }),
              ...(start !== undefined && { start: { dateTime: start } }),
              ...(end !== undefined && { end: { dateTime: end } }),
            },
          });
        },
      },
      {
        name: 'calendar_delete_event',
        description: 'Delete a Google Calendar event. Requires explicit user approval.',
        inputSchema: z.object({
          eventId: z.string(),
          calendarId: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { eventId, calendarId } = args as { eventId: string; calendarId?: string };

          await this.requestJson({
            ...ctx(context),
            method: 'DELETE',
            url: `${CALENDAR_BASE_URL}/calendars/${encodeCalendarPath(calendarId)}/events/${encodeURIComponent(eventId)}`,
          });

          return { deleted: true, eventId };
        },
      },
    ];
  }
}
