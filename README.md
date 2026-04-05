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
- `JWT_EXPIRES_IN` (default `1d`)

Rate limiting values:

- `RATE_LIMIT_WINDOW_MS` (default `900000`)
- `RATE_LIMIT_MAX_REQUESTS` (default `100`)
- `AUTH_RATE_LIMIT_WINDOW_MS` (default `900000`)
- `AUTH_RATE_LIMIT_MAX_REQUESTS` (default `20`)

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

- Auth type: Bearer token (JWT)
- Send token as:

```http
Authorization: Bearer <token>
```

Role behavior:

- `viewer`: read records only
- `analyst`: read records + dashboard analytics
- `admin`: full access (users + records write operations)

Inactive users cannot access protected routes even with valid tokens.

## API Explanation

Base path: `/api`

### Health

- `GET /health`

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me` (protected)

### Users (admin only)

- `GET /users`
- `PATCH /users/:id` (update `role` and/or `isActive`)

### Financial Records

- `GET /records` (viewer/analyst/admin)
- `GET /records/:id` (viewer/analyst/admin)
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

### Dashboard (analyst/admin)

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
- Roles are static and limited to viewer/analyst/admin.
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
