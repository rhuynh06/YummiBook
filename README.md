# YummiBook

YummiBook is a recipe app for browsing, searching, filtering, adding, editing, and viewing recipes.

## Features

- Browse recipes with cuisine, meal-time, dietary, price, and prep-time filters
- Search recipes by name, ingredients, or cuisine
- Add recipes and edit or view their details
- Select and delete multiple recipes from the localhost UI

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Mantine
- **Backend:** Node.js, Express 5, TypeScript
- **Database:** PostgreSQL through Prisma

## Local development

Prerequisites: Node.js/npm and a PostgreSQL database.

1. Clone the repository and enter it:

   ```bash
   git clone https://github.com/rhuynh06/cook-book.git
   cd cook-book
   ```

2. Create `backend/.env` with a `DATABASE_URL` pointing to your database. Do not commit this file.
3. In `backend/`, install dependencies and prepare the database:

   ```bash
   cd backend
   npm install
   npm run prisma:generate
   npm run prisma:migrate
   npm run dev
   ```

   The API runs at `http://localhost:5050`.

4. In a separate terminal, from the repository root, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Vite runs at `http://localhost:5173` and proxies API requests to the local backend.

For a compiled backend, run `npm run build` and then `npm start` from `backend/`. The frontend build writes the static site to `docs/`; the GitHub Pages workflow deploys that directory. Set `VITE_API_BASE_URL` to override the frontend's configured API URL.
