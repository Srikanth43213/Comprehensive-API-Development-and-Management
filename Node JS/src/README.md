# Comprehensive API

## Setup
1. `npm install`
2. Create `.env` with PORT, JWT_SECRET, JWT_EXPIRES_IN
3. `npm run seed`
4. `npm run dev`
5. Open `http://localhost:4000/docs` for Swagger UI.

## Endpoints
- POST /auth/login  - get token
- POST /users - create user (open for demo)
- GET /users - list users (auth required)
- GET /users/:id - get user (auth required)
- PUT /users/:id - update user (auth required)
- DELETE /users/:id - delete user (auth required)

Use `Authorization: Bearer <token>` header for protected endpoints.
