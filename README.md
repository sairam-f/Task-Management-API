# Task Management API

A working **Node.js + Express + MongoDB** API that meets the assignment requirements (auth, refresh tokens, tasks, admin, middleware, security).

## Quick start

1) Install dependencies
```bash
npm install
```

2) Create your env file
```bash
cp .env.example .env
```
Edit `.env` (MongoDB URI + secrets).

3) Run the server
```bash
npm run dev
```

API runs at `http://localhost:<PORT>`.

## Environment variables

- `MONGO_URI` MongoDB connection string
- `JWT_SECRET` access token signing secret
- `JWT_REFRESH_SECRET` refresh token signing secret
- `CORS_ORIGIN` allowed origin (optional)

## Routes

### Auth (`/api/v1/auth`)
- `POST /register`
- `POST /login`
- `GET /me` (auth)
- `POST /logout` (auth)
- `POST /refresh`

### Tasks (`/api/v1/tasks`)
- `POST /` (auth)
- `GET /` (auth) supports `?status=&priority=&search=`
- `GET /:id` (auth) creator/assignee/admin
- `PATCH /:id` (auth) creator/admin any fields; assignee status only
- `DELETE /:id` (auth) creator/admin
- `GET /stats` (auth)

### Admin (`/api/v1/admin`)
- `GET /users` (auth + admin)
- `PATCH /users/:id/role` (auth + admin)
- `DELETE /users/:id` (auth + admin)

## Notes

- Refresh tokens are stored **hashed** in the user document. Logout clears them.
- API responses never include passwords.
- Errors use a consistent JSON shape.
