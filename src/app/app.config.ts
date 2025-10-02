import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { channelModelProvider } from './providers/channel-model.provider';
import { PublicFormSchema } from './schemas/public-form.schema';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    // Register channel models with their schemas
    ...channelModelProvider({
      publicSchema: PublicFormSchema
      // Add other schemas as needed:
      // loginSchema: LoginFormSchema,
      // agentSchema: AgentFormSchema
    })
  ]
};
