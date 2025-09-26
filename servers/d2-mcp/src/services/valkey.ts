import { GlideClient } from '@valkey/valkey-glide';
import { logger, Logger } from '../utils/logger.js';

import dotenv from 'dotenv';
dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

export class ValkeyClient {
  private static instance: ValkeyClient | null = null; // Singleton instance
  private client: GlideClient;
  private logger: Logger;

  private constructor(client: GlideClient) {
    this.client = client;
    this.logger = logger;
  }

  static async connect(): Promise<ValkeyClient> {
    if (ValkeyClient.instance) return ValkeyClient.instance;

    try {
      logger.debug(`Connecting to Valkey...`);
      const client = await GlideClient.createClient({
        addresses: [
          {
            host: process.env.VALKEY_HOST || 'localhost',
            port: Number(process.env.VALKEY_PORT) || 6379,
          },
        ],
      });
      logger.info('Successfully connected to Valkey');
      ValkeyClient.instance = new ValkeyClient(client);
      return ValkeyClient.instance;
    } catch (error) {
      logger.error('Error connecting to Valkey:', error);
      throw error;
    }
  }

  get Client(): GlideClient {
    return this.client;
  }

  async disconnect(): Promise<void> {
    this.logger.info('Disconnecting from Valkey...');
    this.client.close();
    this.logger.info('Disconnected from Valkey');
    ValkeyClient.instance = null; // Allow reconnection
  }
}
