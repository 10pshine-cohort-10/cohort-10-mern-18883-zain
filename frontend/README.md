# Notes App Frontend

The frontend is a React and TypeScript application built with Vite.

## Getting started

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## Checks

```sh
npx tsc -b
npm run build
```

Copy `.env.example` to `.env` to configure `VITE_API_BASE_URL`. Login, signup,
and notes are currently UI-only; the app is not yet connected to the backend.
