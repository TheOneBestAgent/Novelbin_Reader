import { createLogger as createWinstonLogger, format, transports } from 'winston';
import { z } from 'zod';

const envSchema = z.object({
  APP_PORT: z.coerce.number().default(4200),
  API_PORT: z.coerce.number().default(4000),
  UI_PORT: z.coerce.number().default(4173),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  MONGO_URI: z.string().default('mongodb://localhost:27017/reader_suite'),
  MONGODB_URI: z.string().optional(),
  NOVELBIN_BASE_URL: z.string().url().default('https://novelbin.me'),
  NOVELBIN_USER_AGENT: z.string().default('ReaderSuiteBot/1.1 (+https://reader-suite.local)'),
  NOVELBIN_REQUEST_TIMEOUT_MS: z.coerce.number().default(4_500),
  NOVELBIN_CACHE_TTL_MS: z.coerce.number().default(15 * 60 * 1000),
  NOVELBIN_CACHE_SWR_MS: z.coerce.number().default(5 * 60 * 1000),
  NOVELBIN_SEARCH_PAGE_SIZE: z.coerce.number().default(12),
  EDGE_TTS_VOICE: z.string().default('en-US-JennyNeural'),
  IPA_DICTIONARY_BUCKET: z.string().default('s3://ipa-dictionaries'),
  JWT_SECRET: z.string().default('changeme'),
  TTS_QUEUE_NAME: z.string().default('reader-tts'),
  WORKER_CONCURRENCY: z.coerce.number().default(2),
  CHAPTER_CACHE_TTL_MS: z.coerce.number().default(30 * 60 * 1000).optional(),
  CHAPTER_FETCH_CONCURRENCY: z.coerce.number().default(1).optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export const loadEnvConfig = (input: Record<string, unknown> = process.env): EnvConfig => {
  const parsed = envSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.message);
  }
  const mongoUri = parsed.data.MONGODB_URI ?? parsed.data.MONGO_URI;
  return {
    ...parsed.data,
    MONGO_URI: mongoUri,
    MONGODB_URI: mongoUri,
  };
};

export const createLogger = (scope: string) =>
  createWinstonLogger({
    level: process.env.LOG_LEVEL ?? 'info',
    defaultMeta: { scope },
    format: format.combine(
      format.timestamp(),
      format.errors({ stack: true }),
      format.printf(({ level, message, timestamp, scope: metaScope }) => {
        return `[${timestamp}] [${metaScope ?? scope}] ${level}: ${message}`;
      })
    ),
    transports: [new transports.Console()],
  });

export const toHealthCheck = (
  service: string,
  healthy: boolean,
  notes?: string
): { service: string; status: 'pass' | 'warn'; notes?: string } => ({
  service,
  status: healthy ? 'pass' : 'warn',
  notes,
});
