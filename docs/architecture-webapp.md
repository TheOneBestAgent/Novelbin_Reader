# Architecture Documentation - WebApp Backend

**Generated:** 2025-12-15  
**Project Type:** Backend API Server  
**Architecture Pattern:** Service-oriented MVC with separated concerns  

## Executive Summary

The E-reader WebApp Backend is a Node.js/Express-based REST API server designed to provide a comprehensive platform for light novel reading with integrated text-to-speech functionality. The architecture follows a service-oriented design with clear separation between routes, services, models, and middleware layers.

**Key Capabilities:**
- User authentication and profile management
- NovelBin integration for book content discovery
- Personal library management
- Text-to-speech processing (planned)
- IPA pronunciation tools (planned)

**Current Status:** Core authentication and book search functionality complete; core features (TTS, IPA) pending implementation.

## Technology Stack

### Core Technologies

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Runtime** | Node.js | Latest | JavaScript runtime environment |
| **Framework** | Express.js | ^4.18.2 | Web application framework |
| **Database** | MongoDB | Latest | User data and preferences storage |
| **ODM** | Mongoose | Latest | MongoDB object-document mapping |
| **Authentication** | JWT | ^9.0.0 | Stateless user authentication |
| **Security** | Helmet | ^6.0.1 | Security headers middleware |
| **Validation** | express-validator | ^6.15.0 | Request validation middleware |

### Supporting Technologies

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Logging** | Winston | ^3.8.2 | Structured application logging |
| **HTTP Client** | node-fetch | ^3.3.0 | HTTP request handling |
| **HTML Parsing** | Cheerio | ^1.0.0-rc.12 | HTML parsing for web scraping |
| **TTS Engine** | edge-tts | ^6.1.9 | Text-to-speech functionality |
| **Testing** | Jest | ^29.5.0 | Unit and integration testing |
| **Development** | Nodemon | ^2.0.21 | Development server with auto-restart |

## Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Applications                      │
│  (Web Frontend, Mobile Apps, Third-party Integrations)          │
└─────────────────────────┬───────────────────────────────────────┘
                          │ HTTPS/REST API
┌─────────────────────────▼───────────────────────────────────────┐
│                     Load Balancer / Reverse Proxy               │
│                   (nginx, Apache, or Cloud LB)                  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                  Express.js Web Server                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │ Auth Routes │ │ Book Routes │ │ TTS Routes  │ │ IPA Routes  │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │   Middleware│ │ Controllers │ │  Services   │ │   Models    │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ │
└─────────────────────────┬───────────────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────▼──────┐   ┌──────▼─────┐   ┌──────▼──────┐
│   MongoDB    │   │ NovelBin   │   │    Edge     │
│   Database   │   │  Service   │   │     TTS     │
└──────────────┘   └────────────┘   └─────────────┘
```

### Layered Architecture

#### 1. Route Layer (`src/routes/`)
- **Responsibility:** HTTP request/response handling, route definition
- **Pattern:** Express Router with middleware
- **Characteristics:**
  - Input validation using express-validator
  - Authentication middleware integration
  - Error handling and response formatting
  - RESTful API design principles

#### 2. Service Layer (`src/services/`)
- **Responsibility:** Business logic, external integrations, data processing
- **Pattern:** Singleton service classes
- **Characteristics:**
  - Stateless operations
  - External API integration (NovelBin)
  - Error handling and retry mechanisms
  - Caching strategies

#### 3. Model Layer (`src/models/`)
- **Responsibility:** Data schema definition, database operations
- **Pattern:** Mongoose ODM with validation
- **Characteristics:**
  - Schema validation
  - Relationship management
  - Data transformation
  - Query optimization

#### 4. Middleware Layer (`src/middleware/`)
- **Responsibility:** Cross-cutting concerns, request preprocessing
- **Pattern:** Express middleware functions
- **Characteristics:**
  - Authentication/authorization
  - Security headers
  - Rate limiting
  - Request logging

## Component Architecture

### 1. Authentication System

#### User Model Schema
```javascript
{
  // Identity
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // bcrypt hashed
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
  
  // Optional fields
  email: { type: String, sparse: true },
  
  // User Preferences
  preferences: {
    theme: { type: String, enum: ['light', 'dark', 'auto'], default: 'auto' },
    fontSize: { type: Number, min: 12, max: 24, default: 16 },
    fontFamily: { type: String, default: 'Arial' },
    lineHeight: { type: Number, min: 1.2, max: 2.0, default: 1.5 },
    ttsVoice: { type: String, default: 'en-US-JennyNeural' },
    ttsSpeed: { type: Number, min: 0.5, max: 2.0, default: 1.0 },
    ipaSettings: {
      enabled: { type: Boolean, default: true },
      pronunciationDictionary: { type: String, default: 'general' }
    }
  },
  
  metadata: {
    createdAt: { type: Date, default: Date.now }
  }
}
```

#### Authentication Flow
```
1. Client → POST /api/auth/login
2. Route → Validates input (express-validator)
3. Service → Finds user, validates password (bcrypt)
4. JWT → Generates token with user payload
5. Response → Returns token + user profile
6. Client → Stores token for subsequent requests
```

#### JWT Token Structure
```json
{
  "user": {
    "id": "user_id",
    "username": "username",
    "role": "admin|user"
  }
}
```

### 2. Book Management System

#### Book Service Architecture
```
┌─────────────────────────────────────────────┐
│           NovelBinService                   │
├─────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────┐ │
│  │  Search     │ │   Book      │ │Chapter  │ │
│  │  Books      │ │  Details    │ │Content  │ │
│  └─────────────┘ └─────────────┘ └─────────┘ │
├─────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────┐ │
│  │   Cache     │ │   Retry     │ │  Parse  │ │
│  │  Manager    │ │  Mechanism  │ │  HTML   │ │
│  └─────────────┘ └─────────────┘ └─────────┘ │
└─────────────────────────────────────────────┘
```

#### Data Flow: Book Search
```
1. Client → GET /api/books/search?query=novel_name
2. Route → Validates query parameters
3. Service → Checks cache first
4. Service → Fetches from NovelBin.com (if not cached)
5. Service → Parses HTML with Cheerio
6. Service → Returns formatted book data
7. Client → Receives search results
```

#### NovelBin Integration Strategy
- **Web Scraping:** HTML parsing with CSS selectors
- **Retry Logic:** Exponential backoff for failed requests
- **Caching:** In-memory cache with TTL
- **Rate Limiting:** Built-in delays to respect target site
- **Error Handling:** Graceful degradation on parsing failures

### 3. Library Management System

#### Current Status: ❌ Incomplete
- **Book Model:** Missing implementation
- **Database Schema:** Not defined
- **Integration:** Dependencies exist but not connected

#### Expected Architecture
```
┌─────────────────────────────────────────────┐
│           LibraryService                    │
├─────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────┐ │
│  │    Save     │ │   Retrieve  │ │ Remove  │ │
│  │    Book     │ │   Library   │ │  Book   │ │
│  └─────────────┘ └─────────────┘ └─────────┘ │
├─────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────┐ │
│  │ Validation  │ │  Deduplica  │ │  Query  │ │
│  │   Schema    │ │   tion      │ │ Opt.    │ │
│  └─────────────┘ └─────────────┘ └─────────┘ │
└─────────────────────────────────────────────┘
```

## Security Architecture

### Authentication & Authorization

#### JWT-Based Authentication
- **Stateless:** No server-side session storage
- **Token-based:** Bearer token in Authorization header
- **Expiration:** 24-hour token lifetime
- **Security:** HS256 algorithm with environment secret

#### Password Security
- **Hashing:** bcrypt with 10 salt rounds
- **Validation:** Minimum 6 characters
- **Storage:** Never store plaintext passwords

### API Security

#### Security Middleware Stack
```javascript
app.use(helmet());                    // Security headers
app.use(cors());                      // CORS configuration
app.use(limiter);                     // Rate limiting
app.use(auth);                        // JWT authentication
```

#### Rate Limiting Strategy
- **Limit:** 100 requests per 15 minutes per IP
- **Scope:** Applied globally
- **Bypass:** Health check endpoints
- **Response:** 429 status with retry information

#### Input Validation
- **Framework:** express-validator
- **Scope:** All user inputs
- **Sanitization:** XSS protection through validation
- **Location:** Route-level validation

### Data Protection

#### Sensitive Data Handling
- **Environment Variables:** JWT_SECRET, database credentials
- **Password Hashing:** bcrypt for all password storage
- **Token Storage:** Client-side only (no server storage)
- **PII Protection:** Minimal data collection

#### Security Headers (Helmet.js)
- **X-Content-Type-Options:** nosniff
- **X-Frame-Options:** DENY
- **X-XSS-Protection:** 1; mode=block
- **Strict-Transport-Security:** max-age=31536000

## Data Architecture

### Database Strategy

#### MongoDB (Primary Database)
- **Use Case:** User profiles, preferences, library data
- **Schema:** Document-based with validation
- **Connection:** Mongoose ODM for schema enforcement
- **Indexing:** username (unique), createdAt (sorting)

#### In-Memory Caching
- **NovelBinService:** HTML parsing results cache
- **TTL Strategy:** 60 seconds for search, longer for details
- **Cache Key:** Based on query parameters
- **Invalidation:** Time-based expiration

### Data Models

#### User Model (Implemented)
- **Storage:** MongoDB via Mongoose
- **Relationships:** One-to-many with Book library
- **Validation:** Schema-level validation
- **Security:** Password hashing, role-based access

#### Book Model (Missing Implementation)
- **Intended Storage:** MongoDB
- **Purpose:** User's personal library
- **Dependencies:** Requires User model relationship
- **Status:** Referenced but not implemented

## Integration Architecture

### External Services

#### NovelBin Integration
- **Protocol:** HTTP/HTTPS web scraping
- **Authentication:** None required
- **Rate Limiting:** Built-in delays and retry logic
- **Data Format:** HTML parsing to structured JSON
- **Error Handling:** Graceful degradation on failures

#### Edge TTS Integration (Planned)
- **Protocol:** Local/Cloud TTS service
- **Authentication:** API keys (environment variables)
- **Rate Limiting:** Built into service calls
- **Data Format:** Text input, audio output
- **Caching:** Generated audio files

### API Design Principles

#### RESTful Architecture
- **HTTP Methods:** Proper verb usage (GET, POST, DELETE)
- **Resource Naming:** Plural nouns for collections
- **Status Codes:** Appropriate HTTP response codes
- **Idempotency:** Safe operations for GET/DELETE

#### Response Format
```json
{
  "success": true|false,
  "data": {...},
  "message": "string",
  "timestamp": "ISO8601",
  "pagination": {...}
}
```

## Error Handling Architecture

### Error Processing Pipeline
```
1. Exception Occurs
2. Try-Catch in Route Handler
3. Log Error (Winston + Sentry)
4. Format Error Response
5. Send HTTP Response
```

### Error Categories
- **Validation Errors:** 400 Bad Request
- **Authentication Errors:** 401 Unauthorized
- **Not Found Errors:** 404 Not Found
- **Rate Limit Errors:** 429 Too Many Requests
- **Server Errors:** 500 Internal Server Error

### Error Logging
- **Winston:** Structured JSON logging
- **File Rotation:** Separate error and combined logs
- **Sentry Integration:** Optional error tracking
- **Console Output:** Development environment only

## Performance Architecture

### Current Optimizations
- **Async Operations:** Non-blocking I/O operations
- **Caching Strategy:** In-memory caching for external data
- **Rate Limiting:** Prevents API abuse
- **Logging Optimization:** Asynchronous logging

### Performance Considerations
- **Database Indexing:** MongoDB indexes on frequently queried fields
- **Connection Pooling:** MongoDB connection management
- **Response Compression:** Gzip compression (recommended)
- **CDN Integration:** Static assets and generated content

### Scalability Planning
- **Horizontal Scaling:** Stateless design supports load balancing
- **Database Scaling:** MongoDB replica sets for high availability
- **Caching Layer:** Redis for distributed caching
- **Message Queues:** Background processing for heavy operations

## Deployment Architecture

### Container Strategy
```dockerfile
# Multi-stage build recommended
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "src/server.js"]
```

### Environment Configuration
- **Development:** Local MongoDB, development logging
- **Staging:** Test database, reduced logging
- **Production:** Production database, full monitoring

### Monitoring & Observability
- **Health Checks:** `/health` endpoint for load balancers
- **Logging:** Winston structured logging
- **Metrics:** Response times, error rates, request volume
- **Alerting:** Sentry error tracking (production)

## Development Architecture

### Code Organization
```
src/
├── routes/          # API route definitions
├── services/        # Business logic
├── models/          # Data models
├── middleware/      # Cross-cutting concerns
├── controllers/     # Request handlers (empty)
├── config/          # Configuration (empty)
└── utils/           # Utility functions
```

### Testing Strategy
- **Unit Tests:** Service layer testing with Jest
- **Integration Tests:** Route testing with Supertest
- **Test Structure:** Separate test directories per component
- **Coverage:** Authentication, core services, API endpoints

### Development Workflow
- **Hot Reloading:** Nodemon for development
- **Code Quality:** ESLint configuration
- **Version Control:** Git with feature branches
- **Documentation:** Code comments and API documentation

## Current Implementation Status

### ✅ Completed Components
- **User Authentication:** Full implementation with JWT
- **Book Search:** NovelBin integration working
- **Security Layer:** Helmet, CORS, rate limiting
- **Logging System:** Winston + Morgan integration
- **Error Handling:** Centralized error processing

### 🚧 In Progress Components
- **Book Library:** Model exists but implementation missing
- **TTS Integration:** Package installed but routes missing
- **IPA Tools:** Referenced but not implemented

### ❌ Missing Components
- **Book Model:** Required for library functionality
- **TTS Routes:** Core feature implementation needed
- **IPA Routes:** Core feature implementation needed
- **Database Connection:** MongoDB connection setup
- **Configuration Management:** Environment-specific configs

## Migration & Upgrade Path

### Immediate Priorities
1. **Complete Book Model:** Implement missing User-Book relationship
2. **TTS Implementation:** Create text-to-speech routes and services
3. **IPA Implementation:** Create pronunciation tools
4. **Database Setup:** MongoDB connection configuration
5. **Configuration Management:** Environment-specific configs

### Long-term Improvements
1. **TypeScript Migration:** Enhanced type safety
2. **Microservices Split:** Separate services for scalability
3. **GraphQL API:** Alternative to REST for complex queries
4. **Event-Driven Architecture:** Message queues for async processing
5. **API Gateway:** Centralized API management

## Risk Assessment

### Technical Risks
1. **NovelBin Dependency:** External service dependency
   - **Mitigation:** Implement web scraping fallback
2. **Missing Implementations:** Core features incomplete
   - **Mitigation:** Prioritize implementation of TTS and IPA
3. **Security Gaps:** Authentication works but authorization limited
   - **Mitigation:** Implement role-based access control

### Operational Risks
1. **Rate Limiting:** May impact user experience
   - **Mitigation:** Tune limits based on usage patterns
2. **Database Scaling:** MongoDB connection management
   - **Mitigation:** Implement connection pooling
3. **Error Monitoring:** Limited production observability
   - **Mitigation:** Implement comprehensive logging and monitoring

## Conclusion

The WebApp Backend architecture demonstrates a solid foundation with clear separation of concerns and modern development practices. The authentication system is robust, and the NovelBin integration provides a strong foundation for book discovery. However, critical features (TTS, IPA) require implementation to deliver the full value proposition.

The service-oriented architecture provides good extensibility and maintainability, while the security measures protect against common web application vulnerabilities. The development of missing components should focus on maintaining this architectural consistency while delivering the core text-to-speech and pronunciation features that define the application's unique value.
