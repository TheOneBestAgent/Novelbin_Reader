# Required Dependencies for Authentication Implementation

## Missing NPM Packages

The following packages need to be added to `webapp/package.json` for the authentication system to work:

### Core Authentication
```json
{
  "jsonwebtoken": "^9.0.2",
  "bcryptjs": "^2.4.3",
  "@types/bcryptjs": "^2.4.2",
  "@types/jsonwebtoken": "^9.0.5"
}
```

### Input Validation
```json
{
  "express-validator": "^7.0.1",
  "@types/express-validator": "^3.0.0"
}
```

### Database
```json
{
  "mongoose": "^8.0.0",
  "@types/mongoose": "^5.11.97"
}
```

## Installation Commands

Run these commands to install the missing dependencies:

```bash
cd webapp
npm install jsonwebtoken@^9.0.2 bcryptjs@^2.4.3 express-validator@^7.0.1 mongoose@^8.0.0
npm install --save-dev @types/bcryptjs@^2.4.2 @types/jsonwebtoken@^9.0.5 @types/express-validator@^3.0.0 @types/mongoose@^5.11.97
```

## Environment Variables Required

Add these to your `.env` file:

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/reader-suite
# or for production:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/reader-suite

# JWT Secrets (generate secure random strings)
JWT_SECRET=your-super-secure-jwt-secret-key-here
JWT_REFRESH_SECRET=your-super-secure-refresh-secret-key-here

# API Configuration
API_PORT=3000
NODE_ENV=development

# External Services
NOVELBIN_BASE_URL=https://novelbin.com
REDIS_URL=redis://localhost:6379
TTS_QUEUE_NAME=reader-tts

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Database Setup

### MongoDB Connection

Add MongoDB connection to your main application file:

```typescript
// In webapp/apps/reader-api/src/main.ts
import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

connectDB();
```

## Updated Main Application

Replace your main.ts with authentication integration:

```typescript
import express from 'express';
import mongoose from 'mongoose';
import { authRouter } from './routes/auth.router';
import { authenticate } from './middleware/auth.middleware';
import { buildBooksRouter } from './routes/books.router';
import { buildTtsRouter } from './routes/tts.router';

const app = express();

// Public routes
app.use('/api/auth', authRouter);

// Protected routes
app.use('/api/books', authenticate, buildBooksRouter(novelbinService));
app.use('/api/tts', authenticate, buildTtsRouter(queue));

// Admin routes (require admin role)
app.use('/api/admin', authenticate, authorize('admin'), adminRouter);
```

## Security Recommendations

### 1. Password Policy
- Minimum 8 characters
- Must include uppercase, lowercase, number, and special character
- No common passwords
- Password history checking (prevent reuse)

### 2. Token Security
- Short-lived access tokens (24 hours)
- Refresh tokens with longer expiry (7 days)
- Secure token storage (HttpOnly cookies recommended)
- Token rotation on refresh

### 3. Rate Limiting
- Login attempts: 5 per 15 minutes per IP
- Registration: 3 per hour per IP
- Password reset: 3 per hour per email
- General API: 100 per 15 minutes per user

### 4. Input Validation
- Server-side validation for all inputs
- SQL injection prevention
- XSS protection
- CSRF protection for state-changing operations

### 5. Security Headers
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
- Strict-Transport-Security
- Referrer-Policy

## Testing Strategy

### Unit Tests
- Password hashing verification
- JWT token generation/validation
- Input validation rules
- Authentication middleware logic

### Integration Tests
- Complete login/register flows
- Protected route access
- Role-based authorization
- Error handling scenarios

### Security Tests
- SQL injection attempts
- XSS payload testing
- Brute force protection
- Token manipulation testing

## Production Deployment Checklist

- [ ] Strong JWT secrets generated
- [ ] MongoDB connection secured with authentication
- [ ] Rate limiting configured appropriately
- [ ] HTTPS enforced in production
- [ ] Security headers implemented
- [ ] Error logging configured
- [ ] Database backups automated
- [ ] Monitoring and alerting setup
- [ ] Security audit completed
- [ ] Penetration testing performed

## Migration Strategy

1. **Phase 1**: Implement core authentication (Week 1-2)
2. **Phase 2**: Add authorization and rate limiting (Week 3)
3. **Phase 3**: Security hardening and testing (Week 4)
4. **Phase 4**: Production deployment and monitoring (Week 5)