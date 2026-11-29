# LearnEasy

LearnEasy is a coding platform for people who usually get left out of online courses. You can learn in English, Hindi or Marathi, and use it with a screen reader, a keyboard or your voice.

Live site: https://learneasy-frontend-gray.vercel.app

## Why we built it

In July 2026 we taught a class at an NGO. Most of the learners were keen, but the tools we had weren't built for them. Everything was in English, the text was small, and nothing worked well with assistive tech. LearnEasy is what we built after that class.

## What it does

- 10 courses: HTML, CSS, JavaScript, React, Node.js, Express, SQL, MongoDB, accessible design and basic digital skills. Each course has beginner, intermediate and advanced levels, 303 lessons in total.
- Lessons come with theory, examples, practice tasks and an embedded video.
- A coding practice area where HTML, CSS and JavaScript run in a sandboxed preview, and SQL runs in the browser with sql.js. Error messages are explained in simple Hindi and Marathi too.
- A certificate for every level you finish, plus one for the full course. You can download them as PNGs or print them.
- A student dashboard with progress and streaks, and a teacher dashboard where teachers see the learners in their institution.
- A Careers & Schemes page with links to government schemes and job resources.
- Accessibility settings: text size, high contrast, a reading-friendly font, larger controls, keyboard navigation and voice navigation with read-aloud (where the browser's speech API supports it).

## Tech stack

- **Frontend:** React 18, plain JavaScript modules and CSS. There's no bundler; `build.mjs` just copies files into `dist/`.
- **Backend:** Node.js 24 with the built-in HTTP server and `node:sqlite`.
- **Auth:** Firebase Authentication (Google sign-in). The backend checks the Firebase ID token on every private request.
- **Hosting:** the frontend is on Vercel.

Express and MongoDB are only taught in the courses. The app itself doesn't use them.

## Running it locally

You need Node.js 24 or newer.

```bash
# build the frontend
cd frontend
npm run build

# set up and start the backend
cd ../backend
cp .env.example .env      # on Windows: copy .env.example .env
npm test
npm start
```

Then open http://127.0.0.1:4173. The backend serves both the site and the API.

Use that address rather than opening `index.html` directly, because YouTube won't play embedded videos on `file://` pages.

The SQLite database is created at `backend/data/learneasy.sqlite` the first time the server runs.

The tests use in-memory databases, so they don't touch your data and don't need Firebase.

## Setting up Firebase sign-in

1. Create a Firebase project and add a Web App.
2. Turn on Google under **Authentication → Sign-in method**, and add `localhost` and `127.0.0.1` as authorised domains.
3. Put your Web App config into `frontend/public/firebase-config.js`.
4. Set `FIREBASE_PROJECT_ID` in `backend/.env` to the same project ID.

`backend/.env.example` also has optional settings for allowed origins and the database path.

## Adding a teacher

Teachers are added by email in `backend/teacher-allowlist.mjs`, each mapped to an institution ID. The role is assigned on the server after the user signs in, and the app never trusts a role sent from the browser.

## Project structure

```text
frontend/
  index.html          app shell
  build.mjs           copies everything into dist/
  src/App.js          React root
  src/styles/         stylesheets
  public/             feature modules, course content, translations, images
backend/
  server.mjs          API, token checks, static file hosting
  teacher-allowlist.mjs
  *.test.mjs          API and frontend tests
```

## Before using it with real learners

This works fine for a pilot, but a real launch needs a few more things: HTTPS, a proper privacy policy and data retention plan, backups for the database, and a managed database if you run more than one server (SQLite only suits a single server).
