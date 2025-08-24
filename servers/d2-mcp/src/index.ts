process.env.NODE_ENV = process.env.NODE_ENV || 'development';

import { server } from './mcp/server.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import dotenv from 'dotenv';
dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

import logger from './utils/logger.js';

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.info('MCP server is running and connected via stdio transport.');
  logger.info(`API Key: ${process.env.BUNGIE_API_KEY}`);
}

main().catch((error) => {
  logger.error('Fatal error in main():', error);
  process.exit(1);
});
