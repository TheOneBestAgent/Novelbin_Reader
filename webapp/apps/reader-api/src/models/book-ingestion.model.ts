import { Schema, model, type Document, type Model } from 'mongoose';

export type ChapterSnapshot = {
  chapterId: string;
  title: string;
  url: string;
  order: number;
  wordCount?: number;
  releasedAt?: Date | null;
};

export type BookIngestionStatus = 'queued' | 'fetching' | 'ready' | 'error';

export interface BookIngestionDocument extends Document {
  slug: string;
  novelbinUrl: string;
  title: string;
  author: string;
  coverImage: string;
  synopsis: string;
  tags: string[];
  genres: string[];
  status: string | null;
  chaptersCount: number | null;
  ratingScore?: number | null;
  ratingVotes?: number | null;
  ratingScale?: number | null;
  lastUpdatedFromSource?: Date | null;
  chapters: ChapterSnapshot[];
  ingestionStatus: BookIngestionStatus;
  ingestionAttempts: number;
  lastError?: string | null;
  ingestedAt?: Date | null;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ChapterSchema = new Schema<ChapterSnapshot>(
  {
    chapterId: { type: String, required: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    order: { type: Number, required: true },
    wordCount: { type: Number },
    releasedAt: { type: Date },
  },
  { _id: false }
);

const BookIngestionSchema = new Schema<BookIngestionDocument>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    novelbinUrl: { type: String, required: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    coverImage: { type: String, required: true },
    synopsis: { type: String, required: true },
    tags: { type: [String], default: [] },
    genres: { type: [String], default: [] },
    status: { type: String },
    chaptersCount: { type: Number },
    ratingScore: { type: Number },
    ratingVotes: { type: Number },
    ratingScale: { type: Number, default: 10 },
    lastUpdatedFromSource: { type: Date },
    chapters: { type: [ChapterSchema], default: [] },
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
  {
    timestamps: true,
  }
);

export const BookIngestionModel: Model<BookIngestionDocument> =
  model<BookIngestionDocument>('BookIngestion', BookIngestionSchema);
