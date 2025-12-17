# API Contracts - WebApp Backend

**Generated:** 2025-12-15  
**Project Type:** Backend API Server  
**Technology Stack:** Node.js + Express.js  

## Overview

This document describes the REST API contracts for the E-reader web application backend. The API provides endpoints for user authentication, book management, text-to-speech functionality, and IPA tools.

## Base Configuration

- **Base URL:** `http://localhost:3000/api` (development)
- **Authentication:** Bearer Token (JWT)
- **Content-Type:** `application/json`
- **Rate Limiting:** 100 requests per 15 minutes per IP

## Authentication Endpoints (`/api/auth`)

### POST /register
Register a new user account.

**Request:**
```json
{
  "username": "string (min 3 chars)",
  "password": "string (min 6 chars)"
}
```

**Response:**
- **201 Created:**
```json
{
  "token": "jwt_token_string",
  "user": {
    "id": "user_id",
    "username": "string",
    "role": "admin|user"
  }
}
```

- **400 Bad Request:**
```json
{
  "errors": [
    {
      "msg": "Username must be at least 3 characters",
      "param": "username"
    }
  ]
}
```

- **400 Bad Request:**
```json
{
  "message": "User already exists"
}
```

### POST /login
Authenticate user and receive JWT token.

**Request:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
- **200 OK:**
```json
{
  "token": "jwt_token_string",
  "user": {
    "id": "user_id",
    "username": "string",
    "role": "admin|user"
  }
}
```

- **400 Bad Request:**
```json
{
  "errors": [
    {
      "msg": "Username is required",
      "param": "username"
    }
  ]
}
```

- **400 Bad Request:**
```json
{
  "message": "Invalid credentials"
}
```

### GET /profile
Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
- **200 OK:**
```json
{
  "_id": "user_id",
  "username": "string",
  "role": "admin|user",
  "email": "string (optional)",
  "preferences": {
    "theme": "light|dark|auto",
    "fontSize": 16,
    "fontFamily": "Arial",
    "lineHeight": 1.5,
    "ttsVoice": "en-US-JennyNeural",
    "ttsSpeed": 1.0,
    "ipaSettings": {
      "enabled": true,
      "pronunciationDictionary": "general"
    }
  },
  "createdAt": "2025-12-15T20:32:08.291Z"
}
```

- **401 Unauthorized:**
```json
{
  "message": "No token, authorization denied"
}
```

## Book Management Endpoints (`/api/books`)

### GET /search
Search for books from NovelBin.

**Query Parameters:**
- `query` (required): Keyword to search (2-64 characters, sanitized server-side)
- `page` (optional): Page number (default: 1, min: 1, max: 20)
- `limit` (optional): Results per page (default: environment-configured, max: 12)

**Response:**
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "query": "hero",
    "page": 1,
    "pageSize": 9,
    "totalPages": 15,
    "totalResults": null,
    "fetchedAt": "2025-12-17T16:32:41.812Z",
    "results": [
      {
        "id": "hero-of-darkness",
        "slug": "hero-of-darkness",
        "title": "Hero of Darkness",
        "author": "CrimsonWolfAuthor",
        "coverImage": "https://novelbin.me/media/novel_200_89/hero-of-darkness.jpg",
        "synopsis": "A curated synopsis lifted from NovelBin's detail page.",
        "tags": ["Action", "Adventure", "Fantasy"],
        "rating": {
          "score": 8.7,
          "votes": 234,
          "scale": 10
        },
        "latestChapter": {
          "title": "Chapter 1184: The One and Only",
          "url": "https://novelbin.me/novel-book/hero-of-darkness/chapter-1184-the-one-and-only"
        },
        "sourceUrl": "https://novelbin.me/novel-book/hero-of-darkness",
        "lastSyncedAt": "2025-12-17T16:32:41.812Z"
      }
    ]
  },
  "meta": {
    "correlationId": "8f4f1d53-1efe-4f79-8cda-9aa3c448f0a1",
    "cacheStatus": "miss",
    "cachedAt": "2025-12-17T16:32:41.812Z",
    "cacheExpiresAt": "2025-12-17T16:47:41.812Z",
    "revalidateAfter": "2025-12-17T16:52:41.812Z"
  }
}

The response `meta` block publishes cache-TTL data so the UI can display hit/miss/stale badges and drive retry flows:

- `cacheStatus` reflects whether data was served from Redis (`hit`), is being refreshed (`stale`), or was fetched fresh (`miss`).
- Timestamps (`cachedAt`, `cacheExpiresAt`, `revalidateAfter`) give precise expirations and upcoming background refresh times for SWR logic.
- These metrics power observability hooks for `search_duration_ms`, `novelbin_retries`, and the retry CTA that logs the correlation ID before reissuing the query.

- **400 Bad Request:**
```json
{
  "message": "Query parameter is required"
}
```

- **502 Bad Gateway:**
```json
{
  "success": false,
  "error": {
    "code": "NOVELBIN_SEARCH_FAILED",
    "message": "Unable to fetch NovelBin titles right now",
    "details": {
      "correlationId": "8f4f1d53-1efe-4f79-8cda-9aa3c448f0a1"
    }
  }
}
```

### GET /:id
Get detailed information about a specific book.

**Response:**
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "id": "hero-slug",
    "slug": "hero-slug",
    "title": "Hero Title",
    "author": "Author Name",
    "coverImage": "https://novelbin.me/media/hero.jpg",
    "synopsis": "Curated summary...",
    "tags": ["Adventure", "Fantasy"],
    "rating": {
      "score": 8.7,
      "votes": 234,
      "scale": 10
    },
    "latestChapter": {
      "title": "Chapter 102",
      "url": "https://novelbin.me/novel-book/hero-slug/chapter-102"
    },
    "sourceUrl": "https://novelbin.me/novel-book/hero-slug",
    "lastSyncedAt": "2025-12-15T20:32:08.291Z",
    "chapters": [
      {
        "id": "chapter-1",
        "title": "Chapter 1",
        "order": 1,
        "wordCount": 3200,
        "releasedAt": "2025-12-01T08:00:00Z",
        "url": "https://novelbin.me/novel-book/hero-slug/chapter-1"
      }
    ],
    "canonicalSource": "https://novelbin.me/novel-book/hero-slug",
    "status": "Ongoing",
    "chaptersCount": 156
  },
  "meta": {
    "correlationId": "8f4f1d53-1efe-4f79-8cda-9aa3c448f0a1",
    "ingestionStatus": "ready",
    "cachedAt": "2025-12-15T20:31:00.000Z",
    "expiresAt": "2025-12-15T20:46:00.000Z",
    "isStale": false
  }
}
```

- **404 Not Found:**
```json
{
  "message": "Book not found"
}
```

### GET /:id/chapters
Get chapter list for a book (first cached page, stale-while-revalidate).

**Response:**
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "slug": "hero-slug",
    "chapters": [
      {
        "id": "chapter_id",
        "title": "Chapter 1: The Beginning",
        "url": "https://novelbin.com/chapter/chapter_id",
        "releasedAt": "2025-01-01T00:00:00Z",
        "order": 1,
        "wordCount": 0
      }
    ]
  },
  "meta": {
    "ingestionStatus": "ready",
    "correlationId": "8f4f1d53-1efe-4f79-8cda-9aa3c448f0a1"
  }
}
```

### GET /chapters/:chapterId
Get content of a specific chapter.

**Response:**
- **200 OK:**
```json
{
  "id": "chapter_id",
  "title": "Chapter 1: The Beginning",
  "content": "<p>Chapter content HTML...</p>",
  "url": "https://novelbin.com/chapter/chapter_id",
  "prevChapter": "previous_chapter_id",
  "nextChapter": "next_chapter_id",
  "wordCount": 2500,
  "estimatedReadingTime": 13
}
```

- **404 Not Found:**
```json
{
  "message": "Chapter not found"
}
```

- **202 Accepted (ingestion pending):**
```json
{
  "success": true,
  "data": {
    "chapterId": "chapter-1"
  },
  "meta": {
    "ingestionStatus": "queued"
  }
}
```

### POST /save
Save book to user's personal library (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request:**
```json
{
  "bookId": "string",
  "title": "string",
  "author": "string",
  "cover": "string (optional)",
  "description": "string (optional)"
}
```

**Response:**
- **201 Created:**
```json
{
  "_id": "library_entry_id",
  "bookId": "string",
  "title": "string",
  "author": "string",
  "cover": "string",
  "description": "string",
  "userId": "user_id",
  "createdAt": "2025-12-15T20:32:08.291Z"
}
```

- **400 Bad Request:**
```json
{
  "message": "Book already in library"
}
```

### GET /library/me
Get user's personal book library (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
- **200 OK:**
```json
[
  {
    "_id": "library_entry_id",
    "bookId": "string",
    "title": "string",
    "author": "string",
    "cover": "string",
    "description": "string",
    "userId": "user_id",
    "createdAt": "2025-12-15T20:32:08.291Z"
  }
]
```

### DELETE /library/:id
Remove book from user's library (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
- **200 OK:**
```json
{
  "message": "Book removed from library"
}
```

- **404 Not Found:**
```json
{
  "message": "Book not found"
}
```

## Text-to-Speech Endpoints (`/api/tts`)

**Status:** 🚧 **Not Implemented** - Route referenced in server.js but file not found

**Expected Endpoints:**
- POST /speak - Convert text to speech
- GET /voices - List available TTS voices
- POST /settings - Update TTS preferences

## IPA Tools Endpoints (`/api/ipa`)

**Status:** 🚧 **Not Implemented** - Route referenced in server.js but file not found

**Expected Endpoints:**
- POST /pronounce - Get IPA pronunciation
- GET /dictionary - Access pronunciation dictionary
- POST /settings - Update IPA preferences

## Global Endpoints

### GET /health
Health check endpoint.

**Response:**
- **200 OK:**
```json
{
  "status": "OK",
  "timestamp": "2025-12-15T20:32:08.291Z"
}
```

### GET / (404)
Catch-all for undefined routes.

**Response:**
- **404 Not Found:**
```json
{
  "error": "Not found"
}
```

## Error Handling

### Standard Error Response Format
```json
{
  "error": "Error description",
  "timestamp": "2025-12-15T20:32:08.291Z",
  "path": "/api/endpoint",
  "method": "GET"
}
```

### HTTP Status Codes
- **200** - Success
- **201** - Created
- **400** - Bad Request (validation errors)
- **401** - Unauthorized (missing/invalid token)
- **404** - Not Found
- **429** - Too Many Requests (rate limited)
- **500** - Internal Server Error

## Rate Limiting

- **Limit:** 100 requests per 15 minutes per IP
- **Window:** 15 minutes
- **Headers:**
  - `X-RateLimit-Limit`: 100
  - `X-RateLimit-Remaining`: 95
  - `X-RateLimit-Reset`: 1642123456

## Security Features

- **Helmet.js** - Security headers
- **CORS** - Cross-origin resource sharing
- **JWT Authentication** - Stateless authentication
- **bcrypt** - Password hashing (10 salt rounds)
- **Input Validation** - Express-validator middleware

## Data Models

### User Model (MongoDB/Mongoose)
```javascript
{
  username: String (required, unique, 3-50 chars),
  password: String (required, min 6 chars),
  role: String (enum: ['admin', 'user'], default: 'user']),
  email: String (optional, sparse),
  preferences: {
    theme: String (enum: ['light', 'dark', 'auto'], default: 'auto'),
    fontSize: Number (min: 12, max: 24, default: 16),
    fontFamily: String (default: 'Arial'),
    lineHeight: Number (min: 1.2, max: 2.0, default: 1.5),
    ttsVoice: String (default: 'en-US-JennyNeural'),
    ttsSpeed: Number (min: 0.5, max: 2.0, default: 1.0),
    ipaSettings: {
      enabled: Boolean (default: true),
      pronunciationDictionary: String (default: 'general')
    }
  },
  createdAt: Date (default: Date.now)
}
```

### Book Model (Missing Implementation)
**Status:** 🚧 **Not Implemented** - Referenced in routes but model file not found

**Expected Schema:**
```javascript
{
  bookId: String (required, unique per user),
  title: String (required),
  author: String (required),
  cover: String (optional),
  description: String (optional),
  userId: ObjectId (references User),
  createdAt: Date,
  updatedAt: Date
}
```

## Development Notes

### Incomplete Implementations
1. **Book Model** - Referenced in routes but file doesn't exist
2. **TTS Routes** - Referenced in server.js but files don't exist
3. **IPA Routes** - Referenced in server.js but files don't exist
4. **Database Connection** - Uses MongoDB (Mongoose) but SQLite3 also in dependencies

### External Dependencies
- **NovelBin Service** - Web scraping for book data
- **Edge TTS** - Text-to-speech functionality
- **Sentry** - Error monitoring (optional)

## Testing

### Test Files Found
- `src/routes/__tests__/books.integration.test.js`
- `src/services/__tests__/NovelBinService.test.js`

**Framework:** Jest + Supertest

## Monitoring & Logging

- **Winston Logger** - Structured logging to files
- **Sentry Integration** - Error tracking (when configured)
- **Morgan** - HTTP request logging

## Next Steps for Implementation

1. **Create missing Book model** (`src/models/Book.js`)
2. **Implement TTS routes** (`src/routes/tts.js`)
3. **Implement IPA routes** (`src/routes/ipa.js`)
4. **Add database connection setup**
5. **Complete integration tests**
6. **Add API documentation with examples**
### GET /:slug/chapters/:chapterId
Fetch sanitized chapter content with retry/backoff metadata.

**Response:**
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "id": "chapter-1",
    "bookSlug": "hero-slug",
    "title": "Chapter 1",
    "contentHtml": "<p>content...</p>",
    "contentText": "content ...",
    "wordCount": 3200,
    "estimatedReadingTime": 16,
    "prevChapterId": "chapter-0",
    "nextChapterId": "chapter-2"
  },
  "meta": {
    "correlationId": "8f4f1d53-1efe-4f79-8cda-9aa3c448f0a1",
    "ingestionStatus": "ready",
    "isStale": false,
    "cachedAt": "2025-12-15T20:32:08.291Z",
    "expiresAt": "2025-12-15T21:02:08.291Z"
  }
}
```

- **202 Accepted:** same structure as chapters list when ingestion queued.
