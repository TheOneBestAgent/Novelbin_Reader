# Source Tree Analysis - WebApp Backend

**Generated:** 2025-12-15  
**Project Type:** Backend API Server  
**Architecture:** Service-oriented MVC with separated concerns  

## Project Structure

```
webapp/backend/
├── package.json                 # Node.js dependencies and scripts
├── src/                         # Application source code
│   ├── server.js               # 🚪 Entry point - Express server initialization
│   ├── config/                 # Configuration files (empty)
│   ├── controllers/            # Request handlers (empty)
│   ├── middleware/             # Express middleware
│   │   └── auth.js             # 🔐 JWT authentication middleware
│   ├── models/                 # Data models
│   │   └── User.js             # 👤 User model (MongoDB/Mongoose)
│   ├── routes/                 # API route definitions
│   │   ├── auth.js             # 🔑 Authentication routes (/api/auth)
│   │   ├── books.js            # 📚 Book management routes (/api/books)
│   │   ├── tts.js              # 🗣️ TTS routes (missing implementation)
│   │   ├── ipa.js              # 🔤 IPA tools routes (missing implementation)
│   │   └── __tests__/          # Route tests
│   │       └── books.integration.test.js
│   ├── services/               # Business logic layer
│   │   └── NovelBinService.js  # 🕷️ NovelBin web scraping service
│   │   └── __tests__/          # Service tests
│   │       └── NovelBinService.test.js
│   └── utils/                  # Utility functions (empty)
└── logs/                       # Application logs (runtime created)
    ├── error.log              # Winston error logs
    └── combined.log           # Winston combined logs
```

## Critical Directories Analysis

### 🚪 Entry Points

**`src/server.js`** - Main Application Entry Point
- **Purpose:** Express server initialization and middleware configuration
- **Key Responsibilities:**
  - Security middleware (Helmet, CORS, Rate Limiting)
  - Logging setup (Winston + Morgan)
  - Route registration
  - Error handling middleware
  - Sentry integration (optional)
  - Health check endpoint

**Notable Configuration:**
```javascript
// Security & Middleware
app.use(helmet());                    // Security headers
app.use(cors());                      // CORS support
app.use(morgan('combined', {...}));   // HTTP request logging
app.use(limiter);                     // Rate limiting (100 req/15min)

// Route Registration
app.use('/api/auth', authRoutes);     // Authentication
app.use('/api/books', bookRoutes);    // Book management
app.use('/api/tts', ttsRoutes);       // Text-to-speech
app.use('/api/ipa', ipaRoutes);       // IPA tools
```

### 🔐 Authentication Layer

**`src/middleware/auth.js`** - JWT Authentication Middleware
- **Purpose:** Verify JWT tokens from Authorization header
- **Pattern:** Express middleware pattern
- **Flow:** Extract token → Verify JWT → Attach user to request → Continue

### 👤 Data Models

**`src/models/User.js`** - User Data Model
- **Database:** MongoDB (via Mongoose ODM)
- **Schema:** Comprehensive user profile with reading preferences
- **Key Fields:**
  - Authentication: username, password (hashed), role
  - Preferences: theme, font settings, TTS settings, IPA settings
  - Metadata: createdAt timestamp

**`src/models/Book.js`** - Book Model (❌ **Missing Implementation**)
- **Status:** Referenced in routes but file doesn't exist
- **Expected Purpose:** User's personal book library
- **Impact:** Book library endpoints will fail

### 🛣️ API Route Architecture

**`src/routes/auth.js`** - Authentication Routes
- **Pattern:** Express Router with validation middleware
- **Endpoints:**
  - `POST /register` - User registration with validation
  - `POST /login` - User authentication
  - `GET /profile` - Get user profile (protected)

**`src/routes/books.js`** - Book Management Routes
- **Pattern:** Mixed public and protected routes
- **External Integration:** NovelBinService for web scraping
- **Endpoints:**
  - `GET /search` - Search NovelBin (public)
  - `GET /:id` - Get book details (public)
  - `GET /:id/chapters` - Get chapter list (public)
  - `GET /chapters/:chapterId` - Get chapter content (public)
  - `POST /save` - Save to library (protected)
  - `GET /library/me` - Get user library (protected)
  - `DELETE /library/:id` - Remove from library (protected)

**`src/routes/tts.js`** - TTS Routes (❌ **Missing Implementation**)
- **Status:** Referenced in server.js but file doesn't exist
- **Expected Purpose:** Text-to-speech functionality
- **Dependencies:** edge-tts package (installed but unused)

**`src/routes/ipa.js`** - IPA Routes (❌ **Missing Implementation**)
- **Status:** Referenced in server.js but file doesn't exist
- **Expected Purpose:** International Phonetic Alphabet tools
- **Dependencies:** None currently installed

### 🔧 Service Layer

**`src/services/NovelBinService.js`** - NovelBin Integration Service
- **Pattern:** Singleton service class with comprehensive web scraping
- **Architecture Features:**
  - Retry mechanism with exponential backoff
  - In-memory caching with TTL
  - HTML parsing with Cheerio
  - Error handling with Sentry integration
  - Rate limiting consideration

**Key Methods:**
- `searchBooks(query, page, limit)` - Search for books
- `getBookDetails(bookId)` - Get detailed book information
- `getBookChapters(bookId)` - Get chapter list
- `getChapterContent(chapterId)` - Get chapter text content
- `getPopularBooks(page, limit)` - Get popular books

**Scraping Strategy:**
- Uses CSS selectors documented in code comments
- Handles relative URLs and image paths
- Implements content cleaning (removes scripts/styles)
- Calculates reading metrics (word count, estimated time)

## Architecture Patterns

### 1. Layered Architecture
```
┌─────────────────┐
│   Routes Layer  │ ← API endpoints, request/response handling
├─────────────────┤
│  Service Layer  │ ← Business logic, external integrations
├─────────────────┤
│   Model Layer   │ ← Data models, database interactions
├─────────────────┤
│ Middleware Layer│ ← Authentication, validation, security
└─────────────────┘
```

### 2. Service-Oriented Design
- **NovelBinService:** Handles all external API interactions
- **Separation of Concerns:** Routes focus on HTTP, services focus on business logic
- **Testability:** Services can be tested independently

### 3. Middleware Pattern
- **Authentication:** JWT token verification
- **Security:** Helmet, CORS, Rate limiting
- **Logging:** Morgan + Winston integration
- **Error Handling:** Centralized error processing

## Integration Points

### External Dependencies
1. **NovelBin.com** - Web scraping target
2. **Edge TTS** - Text-to-speech service (installed but unused)
3. **MongoDB** - User data storage (Mongoose)
4. **Sentry** - Error monitoring (optional)

### Database Strategy
- **MongoDB** - User profiles and preferences
- **SQLite3** - Listed in dependencies but not used
- **In-Memory Cache** - NovelBinService caching

## Missing Components Analysis

### Critical Gaps
1. **Book Model** - Required for library functionality
2. **TTS Implementation** - Core feature missing
3. **IPA Tools Implementation** - Core feature missing
4. **Database Connection Setup** - MongoDB connection not visible
5. **Controller Layer** - Empty directory, unclear architecture intent

### Development Status
- **Core Authentication:** ✅ Complete
- **Book Search/Display:** ✅ Complete (external scraping)
- **User Library:** ❌ Broken (missing Book model)
- **Text-to-Speech:** ❌ Not implemented
- **IPA Tools:** ❌ Not implemented

## File Dependencies

### Runtime Dependencies
```
server.js
├── requires: authRoutes, bookRoutes, ttsRoutes, ipaRoutes
├── status: ❌ ttsRoutes and ipaRoutes missing
└── impact: Server will fail to start
```

### Route Dependencies
```
books.js
├── requires: Book model, NovelBinService, auth middleware
├── status: ❌ Book model missing
└── impact: Library endpoints will fail
```

### Service Dependencies
```
NovelBinService.js
├── requires: node-fetch, cheerio
├── status: ✅ All dependencies available
└── external: NovelBin.com (web scraping target)
```

## Security Analysis

### Implemented Security Measures
- **Helmet.js** - Security headers (XSS protection, CSP, etc.)
- **CORS** - Cross-origin resource sharing configuration
- **Rate Limiting** - 100 requests per 15 minutes per IP
- **JWT Authentication** - Stateless user authentication
- **bcrypt Password Hashing** - 10 salt rounds
- **Input Validation** - express-validator middleware

### Security Considerations
- **Rate Limiting** - Basic implementation, may need tuning
- **CORS** - Default settings, may need domain-specific configuration
- **JWT Secret** - Environment variable (secure practice)
- **SQL Injection** - Protected by using Mongoose ODM
- **XSS Protection** - Helmet.js provides basic protection

## Performance Considerations

### Current Optimizations
- **Winston Logging** - Asynchronous logging to files
- **Rate Limiting** - Prevents API abuse
- **Caching** - NovelBinService in-memory caching
- **Compression** - Not implemented (consider adding)

### Potential Improvements
- **Database Indexing** - User queries, book searches
- **Response Compression** - Gzip compression for responses
- **Caching Strategy** - Redis for distributed caching
- **Connection Pooling** - Database connection optimization

## Development Workflow

### Code Organization Strengths
- **Clear Separation** - Routes, services, models, middleware
- **Consistent Pattern** - Express Router usage throughout
- **Error Handling** - Centralized error processing
- **Testing Structure** - Dedicated test directories

### Areas for Improvement
- **Missing Implementations** - Several referenced files don't exist
- **Empty Directories** - controllers/ and config/ are empty
- **Documentation** - Limited inline code documentation
- **Type Safety** - JavaScript (consider TypeScript migration)

## Monitoring & Observability

### Logging Strategy
- **Winston** - Structured JSON logging
- **File Rotation** - Separate error and combined logs
- **Morgan** - HTTP request logging with Winston integration
- **Console Logging** - Development environment support

### Error Tracking
- **Sentry Integration** - Optional error monitoring
- **Try-Catch Blocks** - Error handling in route handlers
- **Error Middleware** - Centralized error processing

## Next Steps for Development

### Immediate Priorities
1. **Create missing Book model** - Required for library functionality
2. **Implement TTS routes** - Core feature implementation
3. **Implement IPA routes** - Core feature implementation
4. **Add database connection setup** - MongoDB connection
5. **Fix server.js imports** - Remove or implement missing routes

### Architectural Improvements
1. **Controller Layer** - Implement MVC pattern fully
2. **Configuration Management** - Add config file structure
3. **Environment Setup** - Database connection configuration
4. **API Documentation** - Generate OpenAPI/Swagger docs
5. **Testing Coverage** - Expand test coverage

### Performance & Security
1. **Response Compression** - Add gzip compression
2. **Database Optimization** - Indexing and connection pooling
3. **Security Headers** - Review and enhance Helmet configuration
4. **Rate Limiting** - Consider user-specific rate limits
5. **Caching Strategy** - Implement Redis for production
