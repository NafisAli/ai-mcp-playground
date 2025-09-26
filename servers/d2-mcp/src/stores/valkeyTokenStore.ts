import { ValkeyClient } from '../services/valkey.js';

import { logger, Logger } from '../utils/logger.js';

export class ValkeyTokenStore {
  private valkey: ValkeyClient;
  private logger: Logger;

  private constructor(valkey: ValkeyClient) {
    this.valkey = valkey;
    this.logger = logger;
  }

  static async initialize(): Promise<ValkeyTokenStore> {
    const valkey = await ValkeyClient.connect();
    return new ValkeyTokenStore(valkey);
  }

  async saveAccessToken(
    { accessToken: string, idToken: string, refreshToken: string, clientId: string, scope: string },
    expiresInSeconds: number
  ): Promise<string> {}
}
