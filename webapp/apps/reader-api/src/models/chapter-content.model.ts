import { Schema, model, type Document, type Model } from 'mongoose';

export interface ChapterContentDocument extends Document {
  chapterId: string;
  bookSlug: string;
  title: string;
  contentHtml: string;
  contentText: string;
  wordCount: number;
  estimatedReadingTime: number;
  prevChapterId?: string | null;
  nextChapterId?: string | null;
  releaseDate?: Date | null;
  ingestionStatus: 'queued' | 'fetching' | 'ready' | 'error';
  ingestionAttempts: number;
  lastError?: string | null;
  ingestedAt?: Date | null;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ChapterContentSchema = new Schema<ChapterContentDocument>(
  {
    chapterId: { type: String, required: true, unique: true, index: true },
    bookSlug: { type: String, required: true, index: true },
    title: { type: String, required: true },
    contentHtml: { type: String, required: true },
    contentText: { type: String, required: true },
    wordCount: { type: Number, required: true },
    estimatedReadingTime: { type: Number, required: true },
    prevChapterId: { type: String },
    nextChapterId: { type: String },
    releaseDate: { type: Date },
    ingestionStatus: {
      type: String,
      enum: ['queued', 'fetching', 'ready', 'error'],
      default: 'queued',
      index: true,
    },
    ingestionAttempts: { type: Number, default: 0 },
    lastError: { type: String },
    ingestedAt: { type: Date },
    expiresAt: { type: Date, index: true, expires: 0 },
  },
  { timestamps: true }
);

export const ChapterContentModel: Model<ChapterContentDocument> = model<ChapterContentDocument>(
  'ChapterContent',
  ChapterContentSchema
);
