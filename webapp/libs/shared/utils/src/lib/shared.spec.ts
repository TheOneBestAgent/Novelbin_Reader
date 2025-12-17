import { describe, expect, it } from 'vitest';
import { createLogger, loadEnvConfig, toHealthCheck } from './shared';

describe('utils', () => {
  it('parses env config with defaults', () => {
    const config = loadEnvConfig({ API_PORT: '8080', REDIS_URL: 'redis://cache:6379' });
    expect(config.API_PORT).toBe(8080);
    expect(config.REDIS_URL).toBe('redis://cache:6379');
    expect(config.APP_PORT).toBeGreaterThan(0);
  });

  it('creates scoped loggers', () => {
    const logger = createLogger('spec');
    expect(logger.defaultMeta?.scope).toBe('spec');
  });

  it('maps booleans to health summaries', () => {
    expect(toHealthCheck('redis', true)).toEqual({ service: 'redis', status: 'pass' });
  });
});
