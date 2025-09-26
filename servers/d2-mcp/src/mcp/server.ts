import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  BungieMembershipType,
  HttpClient,
  HttpClientConfig,
  searchDestinyPlayerByBungieName,
  ServerResponse,
} from 'bungie-api-ts/destiny2';
import { UserInfoCard } from 'bungie-api-ts/user';
import { z } from 'zod';

import dotenv from 'dotenv';
dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

import { logger } from '../utils/logger.js';

// Create an MCP server
const server = new McpServer({
  name: 'demo-server',
  version: '1.0.0',
  capabilities: {
    tools: {},
    logging: {},
  },
});

const $http: HttpClient = async <Return>(config: HttpClientConfig): Promise<Return> => {
  const { method, url, params, body } = config;

  // Build query string if params are provided
  const queryString = params ? '?' + new URLSearchParams(params).toString() : '';

  logger.info(
    `Making ${method} request to ${url + queryString} with body: ${JSON.stringify(body)}, apiKey: ${
      process.env.BUNGIE_API_KEY || ''
    }`
  );

  const response = await fetch(url + queryString, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-API-Key': process.env.BUNGIE_API_KEY || '' },
    body: body ? JSON.stringify(body) : undefined,
  });

  return response.json() as Promise<Return>;
};

server.registerTool(
  'search-destiny-player-by-bungie-name',
  {
    title: 'Search Destiny Player by Bungie Name',
    description: 'Search for a Destiny 2 player by their Bungie name.',
    inputSchema: {
      displayName: z.string().describe('The Bungie name of the player to search for.'),
      displayNameCode: z
        .string()
        .length(4)
        .regex(/^\d+$/, 'String must contain only numbers.')
        .describe('The Bungie name code of the player to search for.'),
    },
    annotations: {
      title: 'Search Destiny Player',
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: true,
    },
  },

  async ({ displayName, displayNameCode }) => {
    const response: ServerResponse<UserInfoCard[]> = await searchDestinyPlayerByBungieName(
      $http,
      {
        membershipType: BungieMembershipType.TigerSteam,
      },
      {
        displayName,
        displayNameCode: parseInt(displayNameCode, 10),
      }
    );

    logger.info(`searchDestinyPlayerByBungieName response: ${JSON.stringify(response)}`);

    return {
      content: [
        {
          type: 'text',
          text: `Searching for Destiny 2 player: ${displayName} (Code: ${displayNameCode}). ${JSON.stringify(
            response
          )}`,
        },
      ],
    };
  }
);

export { server };
