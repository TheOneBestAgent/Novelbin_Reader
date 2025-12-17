import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

// User schema validation
export const UserSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email().optional(),
  password: z.string().min(8),
  role: z.enum(['user', 'admin']).default('user'),
  preferences: z.object({
    theme: z.enum(['light', 'dark', 'auto']).default('auto'),
    fontSize: z.number().min(12).max(24).default(16),
    fontFamily: z.string().default('Arial'),
    lineHeight: z.number().min(1.2).max(2.0).default(1.5),
    ttsVoice: z.string().default('en-US-JennyNeural'),
    ttsSpeed: z.number().min(0.5).max(2.0).default(1.0),
    ipaSettings: z.object({
      enabled: z.boolean().default(true),
      pronunciationDictionary: z.string().default('general')
    })
  }),
  isActive: z.boolean().default(true),
  lastLoginAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type UserDocument = Document & z.infer<typeof UserSchema>;

const UserModelSchema = new Schema<UserDocument>({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    match: /^[a-zA-Z0-9_]+$/
  },
  email: {
    type: String,
    sparse: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto'
    },
    fontSize: {
      type: Number,
      min: 12,
      max: 24,
      default: 16
    },
    fontFamily: {
      type: String,
      default: 'Arial'
    },
    lineHeight: {
      type: Number,
      min: 1.2,
      max: 2.0,
      default: 1.5
    },
    ttsVoice: {
      type: String,
      default: 'en-US-JennyNeural'
    },
    ttsSpeed: {
      type: Number,
      min: 0.5,
      max: 2.0,
      default: 1.0
    },
    ipaSettings: {
      enabled: {
        type: Boolean,
        default: true
      },
      pronunciationDictionary: {
        type: String,
        default: 'general'
      }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLoginAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      delete ret.password;
      return ret;
    }
  }
});

// Indexes for performance
UserModelSchema.index({ username: 1 });
UserModelSchema.index({ email: 1 });
UserModelSchema.index({ createdAt: -1 });

// Pre-save middleware for password hashing
UserModelSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Password comparison method
UserModelSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Update last login
UserModelSchema.methods.updateLastLogin = function() {
  this.lastLoginAt = new Date();
  return this.save();
};

export const User = mongoose.model<UserDocument>('User', UserModelSchema);