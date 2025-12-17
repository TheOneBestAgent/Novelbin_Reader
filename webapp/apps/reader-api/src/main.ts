import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env';
import { logger } from './logger';
import Redis from 'ioredis';
import { NovelbinService } from './services/novelbin.service';
import { BookIngestionService } from './services/book-ingestion.service';
import { ChapterIngestionService } from './services/chapter-ingestion.service';
import { TtsQueue } from './services/tts-queue';
import { authenticate, userRateLimit } from './middleware/auth.middleware';
import { authRouter } from './routes/auth.router';
import { buildBooksRouter } from './routes/books.router';
import { buildHealthRouter } from './routes/health.router';
import { buildTtsRouter } from './routes/tts.router';

// Initialize services
const redis = new Redis(env.REDIS_URL);
const novelbinService = new NovelbinService(env, { redis });
const ingestionService = new BookIngestionService(env, { redis, novelbin: novelbinService });
const chapterIngestionService = new ChapterIngestionService(env, { redis, novelbin: novelbinService });
const queue = new TtsQueue(env);

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

// Initialize Express app
const app = express();
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 60,
  })
);
app.use(morgan('dev'));

// Public routes
app.get('/', (_req, res) => res.redirect('/api/health'));
app.use('/api/auth', authRouter);
app.use('/api/health', buildHealthRouter(env));

// Protected routes
app.use(
  '/api/books',
  authenticate,
  userRateLimit(),
  buildBooksRouter(novelbinService, ingestionService, chapterIngestionService)
);
app.use('/api/tts', authenticate, userRateLimit(), buildTtsRouter(queue));

// Start server
const startServer = async () => {
  await connectDB();
  
  const server = app.listen(env.API_PORT, () => {
    logger.info(`Reader API listening on port ${env.API_PORT}`);
  });

  server.on('error', (error) => {
    logger.error(`Reader API failed to boot: ${error}`);
    process.exit(1);
  });
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await mongoose.connection.close();
  await redis.quit();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await mongoose.connection.close();
  await redis.quit();
  process.exit(0);
});

// Start the server
startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
