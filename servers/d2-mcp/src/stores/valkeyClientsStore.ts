import { OAuthRegisteredClientsStore } from '@modelcontextprotocol/sdk/server/auth/clients.js';
import { OAuthClientInformationFull } from '@modelcontextprotocol/sdk/shared/auth.js';
import { ValkeyClient } from '../services/valkey.js';

import { logger, Logger } from '../utils/logger.js';

export class ValkeyClientsStore implements OAuthRegisteredClientsStore {
  private valkey: ValkeyClient;
  private logger: Logger;

  private constructor(valkey: ValkeyClient) {
    this.valkey = valkey;
    this.logger = logger;
  }

  static async initialize(): Promise<ValkeyClientsStore> {
    const valkey = await ValkeyClient.connect();
    return new ValkeyClientsStore(valkey);
  }

  async registerClient(clientMetaData: OAuthClientInformationFull) {
    try {
      await this.valkey.Client.set(clientMetaData.client_id, JSON.stringify(clientMetaData));
    } catch (error) {
      this.logger.error('Error registering client:', error);
    }
    return clientMetaData;
  }

  async getClient(clientId: string): Promise<OAuthClientInformationFull | undefined> {
    let clientData = undefined;

    try {
      clientData = await this.valkey.Client.get(clientId);
    } catch (error) {
      this.logger.error('Error fetching client:', error);
    }

    return clientData ? JSON.parse(clientData as string) : undefined;
  }
}
