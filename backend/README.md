# Finance Dashboard Backend

Backend API for a finance dashboard system with role-based access control, financial record management, and summary analytics.

## Goal

This project demonstrates a practical backend design for:

- Managing users and access roles
- Managing financial records (income/expense entries)
- Exposing dashboard-level analytics for frontend consumption
- Enforcing authorization rules at API level

## Tech Stack

- Node.js
- Express.js
- MongoDB + Mongoose
- JWT authentication
- bcrypt password hashing

## Key Features

- User registration and login
- Token-based authentication (JWT)
- Role-based authorization: `viewer`, `analyst`, `admin`
- User active/inactive status enforcement
- Financial records CRUD with soft delete
- Record listing with filters, search, and pagination
- Dashboard summary and monthly trend APIs
- Centralized error handling and validation
- API rate limiting (general + auth-specific)

## Project Structure

```text
src/
  app.js
  server.js
  config/
    db.js
  controllers/
    authController.js
    userController.js
    financialRecordController.js
    dashboardController.js
  middleware/
    authMiddleware.js
    validateMiddleware.js
    errorMiddleware.js
  models/
    User.js
    FinancialRecord.js
  routes/
    authRoutes.js
    userRoutes.js
    financialRecordRoutes.js
    dashboardRoutes.js
  utils/
    asyncHandler.js
    apiError.js
    constants.js
postman/
  finance-dashboard.postman_collection.json
```

## Prerequisites

- Node.js 18+
- MongoDB running locally or remotely
- npm

## Setup Process

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

3. Configure `.env` values.

4. Start the server in development mode:

```bash
npm run dev
```

5. Or start in normal mode:

```bash
npm start
```

## Environment Variables

Required core values:

- `PORT` (default `5000`)
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN` (default `15m`)

Refresh token and auth flows:

- `REFRESH_TOKEN_TTL_DAYS` (default `7`)
- `PASSWORD_RESET_TOKEN_TTL_MINUTES` (default `60`)
- `EMAIL_VERIFICATION_TOKEN_TTL_HOURS` (default `24`)
- `REQUIRE_EMAIL_VERIFICATION` (`true` or `false`, default `false`)

Rate limiting values:

- `RATE_LIMIT_WINDOW_MS` (default `900000`)
- `RATE_LIMIT_MAX_REQUESTS` (default `100`)
- `AUTH_RATE_LIMIT_WINDOW_MS` (default `900000`)
- `AUTH_RATE_LIMIT_MAX_REQUESTS` (default `20`)
- `LOGIN_RATE_LIMIT_WINDOW_MS` (default `900000`)
- `LOGIN_RATE_LIMIT_MAX_REQUESTS` (default `10`)
- `FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS` (default `3600000`)
- `FORGOT_PASSWORD_RATE_LIMIT_MAX_REQUESTS` (default `5`)

## Persistence Approach

This project uses a document database: MongoDB, accessed through Mongoose models.

- Storage type: persistent, real database (not in-memory, not mock)
- Connection setup: `src/config/db.js` via `MONGO_URI`
- Main collections:
  - `users` for authentication/authorization data
  - `financialrecords` for income/expense entries

Why this choice fits this project:

- Flexible schema for iterative dashboard requirements
- Native aggregation support for summary and trend APIs
- Fast development workflow with Mongoose models and validation

Clarification:

- No simplified or mock storage is used in the current implementation.

## Authentication and Authorization

- Auth type: short-lived access token (JWT) + long-lived refresh token
- Access token is returned in the JSON response and should be sent as:

```http
Authorization: Bearer <access_token>
```

- Refresh token is a random secret stored only in an HTTP-only cookie (`refreshToken`) scoped to `/api/auth` and used with:
  - `POST /api/auth/refresh` to rotate the refresh token and issue a new access token
  - `POST /api/auth/logout` to invalidate the current refresh token
  - `POST /api/auth/logout-all` (requires an access token) to invalidate all refresh tokens for the user

Role behavior:

- `user`: read records and dashboard analytics
- `admin`: full access (users + records write operations)

Inactive users cannot access protected routes even with valid tokens.

If `REQUIRE_EMAIL_VERIFICATION=true`, users must verify their email before they can log in.

## API Explanation

Base path: `/api`

### Health

- `GET /health`

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me` (protected)
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/logout-all` (protected)
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/verify-email`

Auth security details:

- Login attempts are rate-limited per IP+email using `LOGIN_RATE_LIMIT_*`.
- Forgot-password requests are rate-limited per IP+email using `FORGOT_PASSWORD_RATE_LIMIT_*`.
- Refresh tokens are rotated on every successful `POST /auth/refresh` call and stored as hashed values in the database.
- Password reset and email verification links are generated with single-use, time-limited tokens and are logged to the server console by default. You can wire these into a real email service in production.

### Users (admin only)

- `GET /users`
- `PATCH /users/:id` (update `role` and/or `isActive`)

### Financial Records

- `GET /records` (user/admin)
- `GET /records/:id` (user/admin)
- `POST /records` (admin)
- `PATCH /records/:id` (admin)
- `DELETE /records/:id` (admin, soft delete)

Records query params:

- `type=income|expense`
- `category=<categoryName>`
- `q=<searchText>` searches in category and notes
- `startDate=YYYY-MM-DD`
- `endDate=YYYY-MM-DD`
- `page=<number>`
- `limit=<number>`

### Dashboard (user/admin)

- `GET /dashboard/summary`
- `GET /dashboard/trends/monthly`

## Response and Error Format

Typical success response:

```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```

Typical error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": ["field is required"]
}
```

Common status codes:

- `200` OK
- `201` Created
- `400` Bad Request
- `401` Unauthorized
- `403` Forbidden
- `404` Not Found
- `409` Conflict
- `500` Internal Server Error

## Assumptions Made

- MongoDB is available and reachable at startup.
- A single JWT secret is used for signing and verification.
- Roles are static and limited to user/admin.
- Financial amounts are non-negative values.
- Deleted records should be hidden, not physically removed.

## Tradeoffs Considered

- Soft delete preserves historical data, but increases query complexity.
- Custom validation keeps dependencies small, but is less expressive than schema validators like Joi/Zod.
- In-memory rate limiting is simple, but not ideal for horizontal scaling.
- JWT-only auth avoids server session state, but requires token handling discipline on clients.
- No automated tests yet to keep scope focused on backend feature delivery.

## Known Gaps

- No refresh token or logout token invalidation strategy.
- No audit logging for sensitive user/record changes.
- No OpenAPI/Swagger spec yet.
- No CI test pipeline configured.

## Postman Collection

- File: `postman/finance-dashboard.postman_collection.json`
- Includes auth flow, RBAC checks, CRUD coverage, dashboard tests, and search tests.

Run with Newman:

```bash
npx newman run postman/finance-dashboard.postman_collection.json
```
