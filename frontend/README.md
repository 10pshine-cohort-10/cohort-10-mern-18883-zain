# Notes App Frontend

The frontend is a React and TypeScript application built with Vite and
integrated with the Notes App backend API.

## Getting started

Configure the backend API URL by copying `.env.example` to `.env`. Set
`VITE_API_BASE_URL` to the backend API base URL; for local development, use
`http://localhost:5000/api`.

Install dependencies and start the frontend development server:

```sh
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## Features

- Signup and login submit requests to the backend authentication API.
- The authentication context keeps the current user and JWT in memory and
  stores the JWT in `sessionStorage` for the browser session.
- On page load, the frontend restores the session by requesting the current
  user with the stored Bearer token. Invalid or missing-user sessions are
  cleared; logout removes the stored token and clears the current user.
- The Notes dashboard loads the signed-in user's notes and supports creating,
  listing, editing, deleting, and searching notes through the backend API.
  Notes API requests include the JWT as a Bearer token.

## Checks

```sh
npx tsc -b
npm run build
```
