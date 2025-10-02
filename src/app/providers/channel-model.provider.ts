import {InjectionToken, Provider} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {ZodSchema} from 'zod';
import {ChannelModelService} from '../services/channel-model.service';
import {Channel} from '../enums/channels';

// Type-safe injection tokens for each channel
export const LOGIN_MODEL_TOKEN = new InjectionToken<FormGroup>('LoginChannelModel');
export const AGENT_MODEL_TOKEN = new InjectionToken<FormGroup>('AgentChannelModel');
export const PUBLIC_MODEL_TOKEN = new InjectionToken<FormGroup>('PublicChannelModel');

// Configuration for channel model providers
interface ChannelModelConfig {
  loginSchema?: ZodSchema;
  agentSchema?: ZodSchema;
  publicSchema?: ZodSchema;
}

export const channelModelProvider = (config: ChannelModelConfig): Provider[] => {
  const providers: Provider[] = [ChannelModelService];

  if (config.loginSchema) {
    providers.push({
      provide: LOGIN_MODEL_TOKEN,
      useFactory: (service: ChannelModelService): FormGroup =>
        service.createChannelModel(config.loginSchema!),
      deps: [ChannelModelService],
    });
  }

  if (config.agentSchema) {
    providers.push({
      provide: AGENT_MODEL_TOKEN,
      useFactory: (service: ChannelModelService): FormGroup =>
        service.createChannelModel(config.agentSchema!),
      deps: [ChannelModelService],
    });
  }

  if (config.publicSchema) {
    providers.push({
      provide: PUBLIC_MODEL_TOKEN,
      useFactory: (service: ChannelModelService): FormGroup =>
        service.createChannelModel(config.publicSchema!),
      deps: [ChannelModelService],
    });
  }

  return providers;
}

// Convenience function for single channel setup
export const createChannelProvider = (channel: Channel, schema: ZodSchema): Provider[] => {
  switch (channel) {
    case Channel.LOGIN:
      return channelModelProvider({ loginSchema: schema });
    case Channel.AGENT:
      return channelModelProvider({ agentSchema: schema });
    case Channel.PUBLIC:
      return channelModelProvider({ publicSchema: schema });
    default:
      throw new Error(`Unsupported channel: ${channel}`);
  }
}
