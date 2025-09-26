import { JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import { EventId, EventStore, StreamId } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { ValkeyClient } from '../services/valkey.js';

import { logger, Logger } from '../utils/logger.js';

export class ValkeyEventStore implements EventStore {
  private valkey: ValkeyClient;
  private logger: Logger;

  private constructor(valkey: ValkeyClient) {
    this.valkey = valkey;
    this.logger = logger;
  }

  static async initialize(): Promise<ValkeyEventStore> {
    const valkey = await ValkeyClient.connect();
    return new ValkeyEventStore(valkey);
  }

  /**
   * Generates a unique event ID for a given stream ID
   */
  private generateEventId(streamId: StreamId): EventId {
    return `${streamId}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
  }

  /**
   * Extracts the stream ID from an event ID
   */
  private getStreamIdFromEventId(eventId: EventId): StreamId {
    const parts = eventId.split('_');
    return parts.length > 0 ? parts[0] : '';
  }

  /**
   * Stores an event with a generated event ID
   * Implements EventStore.storeEvent
   */
  async storeEvent(streamId: StreamId, message: JSONRPCMessage): Promise<EventId> {
    const eventId = this.generateEventId(streamId);

    try {
      await this.valkey.Client.hset(streamId, [{ field: 'value', value: JSON.stringify({ eventId, message }) }]);
    } catch (error) {
      this.logger.error('Error storing event:', error);
      throw error;
    }

    return eventId;
  }

  /**
   * Replays events that occurred after a specific event ID
   * Implements EventStore.replayEventsAfter
   */
  async replayEventsAfter(
    lastEventId: EventId,
    { send }: { send: (eventId: EventId, message: JSONRPCMessage) => Promise<void> }
  ): Promise<StreamId> {
    // Extract the stream ID from the event ID
    const streamId = this.getStreamIdFromEventId(lastEventId);

    if (!streamId) return '';

    // Check if the event exists
    const eventExist: number | undefined = await this.valkey.Client?.exists([`${streamId}`]);

    if (!lastEventId || !eventExist) return '';

    let foundLastEvent = false;

    try {
      const allEvents = (await this.valkey.Client?.hgetall(streamId)) || [];

      for (const event of allEvents) {
        const eventValue: { eventId: EventId; message: JSONRPCMessage } = JSON.parse(event.value as string);
        // Start sending events after we find the lastEventId
        if (eventValue.eventId === lastEventId) {
          foundLastEvent = true;
          continue;
        }

        if (foundLastEvent) await send(eventValue.eventId, eventValue.message);
      }
    } catch (error) {
      this.logger.error('Error replaying events:', error);
      throw error;
    }

    return streamId;
  }
}
