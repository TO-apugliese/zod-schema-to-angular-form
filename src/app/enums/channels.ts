/**
 * Defines the available channels for the multi-channel form management system.
 * Each channel represents a distinct business domain with its own validation rules.
 */
export enum Channel {
  /** Authentication and user login forms */
  LOGIN = 'login-channel',

  /** Publicly accessible forms (contact, registration, etc.) */
  PUBLIC = 'public-channel',

  /** Internal agent/representative forms and workflows */
  AGENT = 'agent-channel',
}

/**
 * Type-safe channel keys for additional type checking
 */
export type ChannelKey = keyof typeof Channel;

/**
 * Channel values as union type for strict typing
 */
export type ChannelValue = `${Channel}`;
