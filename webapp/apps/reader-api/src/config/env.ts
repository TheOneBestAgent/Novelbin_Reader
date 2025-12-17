import { loadEnvConfig } from '@reader-suite/utils';

export const env = loadEnvConfig();

export type AppEnv = typeof env;
