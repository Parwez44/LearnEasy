# LearnEasy

LearnEasy is an inclusive learning platform for independent learners, institutions, and educators. The interface uses a violet `#7F00FF` and white SaaS design, with English, Hindi, and Marathi support.

## Technology stack

- **Frontend:** React 18 mounts the application, with JavaScript feature modules and CSS. The project uses a small static build script rather than JSX or a frontend bundler.
- **Backend:** Node.js 24+ with the built-in HTTP server and `node:sqlite` for account, progress, activity, and certificate data.
- **Sign-in:** Firebase Authentication with Google sign-in. The backend verifies Firebase ID tokens before serving private API data.
- **Practice:** HTML, CSS, and JavaScript run in a sandboxed browser preview. SQL practice uses sql.js in the browser.
- **Database:** SQLite is the runtime database. React, Node.js, Express, and MongoDB are also covered by LearnEasy courses; Express and MongoDB are not used by the current application backend.

## Access and roles

Only **Home**, **About Us**, **Privacy**, **Terms**, and the **sign-in page** are public. The course catalogue, course lessons, practice, student and teacher dashboards, careers and schemes, certificates, achievements, and accessibility preferences require a signed-in account. After sign-in, LearnEasy returns the learner to the page they originally requested.

Every signed-in account receives an individual learner profile. Teacher access is assigned on the backend from the verified email allowlist in `backend/teacher-allowlist.mjs`. The current pilot teacher is `parwez4400@gmail.com`, assigned to `learneasy-pilot`. Learner accounts without an institution assignment are enrolled in that pilot institution so its verified teacher can see their progress. Teachers only see learner accounts assigned to their institution; client-provided role or institution values are not trusted.

## Project structure

```text
LearnEasy/
├── README.md
├── frontend/
│   ├── index.html                 # App shell and React runtime loader
│   ├── package.json               # Frontend build command
│   ├── build.mjs                  # Copies source assets into dist/
│   ├── src/
│   │   ├── App.js                 # React root and route-render bridge
│   │   └── styles/                # Frontend stylesheets
│   ├── public/                    # JavaScript modules, course data, Firebase client
│   └── dist/                      # Built frontend served by the backend
└── backend/
    ├── server.mjs                 # HTTP API, Firebase token checks, static hosting
    ├── server.test.mjs            # API and data-isolation integration tests
    ├── frontend.test.mjs          # Frontend and full-stack feature tests
    ├── teacher-allowlist.mjs      # Verified teacher email-to-institution mapping
    ├── package.json
    └── .env.example
```

The backend creates `backend/data/learneasy.sqlite` on first run. Local databases, Firebase secrets, and other runtime data are not included in this archive.

## Included features

- Ten learning tracks, each with beginner, intermediate, and advanced lessons, theory, examples, practice tasks, and lesson videos. Videos play inside the lesson page using the YouTube IFrame Player API (`frontend/public/video-player.js`). If an uploader has disabled embedding for a video, the player automatically tries the next video listed for that course and only shows a "Watch on YouTube" fallback card when none can be embedded. Edit `LESSON_VIDEOS` in that file to change the videos; open the site via `http://127.0.0.1:4173` (not by double-clicking `index.html`), because YouTube refuses to play embeds from `file://` pages.
- Account-specific lesson completion, progress dashboards, and teacher reporting.
- Certificates: one for each level a learner finishes (Beginner, Intermediate, Advanced) and one more for completing the whole course. Each can be downloaded as a PNG or printed from the Certificates page. Existing databases are migrated automatically.
- Student and institution-scoped teacher dashboards populated by the backend.
- HTML, CSS, JavaScript, and SQL practice, with localized beginner-friendly error explanations in Hindi and Marathi.
- English, Hindi, and Marathi interface support; voice navigation uses the browser speech API when available.
- Accessibility controls for text size, contrast, reading font, keyboard navigation, and larger controls.
- Careers and schemes resource links, About Us, and responsive layouts.

## Requirements

- Node.js 24 or newer. The backend uses the built-in `node:sqlite` module.
- A modern browser with internet access for the pinned React runtime, Google Fonts, YouTube videos, Firebase sign-in, and the optional sql.js download.
- Firebase Web App configuration and a Firebase project ID for live Google authentication and private API use. The app can be built and its automated tests run without Firebase credentials.

## Build, test, and run

From the extracted `LearnEasy` folder, use PowerShell:

```powershell
cd frontend
npm run build
cd ..\backend
npm test
npm start
```

Open `http://127.0.0.1:4173`. The backend serves both the built frontend and API from one origin. The test suite uses isolated in-memory databases and checks the frontend-to-backend flow, private-route access rules, course progress, account isolation, teacher permissions, certificates, practice tools, language/accessibility wiring, course content, and static asset delivery.

## Configure Firebase Google sign-in

1. Create a Firebase project, register a Web App, enable Google under **Authentication → Sign-in method**, and add `localhost` and `127.0.0.1` as authorized domains.
2. Replace the placeholder values in `frontend/public/firebase-config.js` with the Web App API key, auth domain, project ID, and app ID.
3. Set `FIREBASE_PROJECT_ID` to the same project ID before starting the backend. In PowerShell:

   ```powershell
   $env:FIREBASE_PROJECT_ID = "your-firebase-project-id"
   npm start
   ```

The backend reads environment variables directly; it does not load `.env` automatically. `backend/.env.example` lists optional settings. Keep private service-account credentials out of the frontend and archive. Firebase Web configuration is public by design; restrict the API key to the services and websites you use.

## Add a teacher

Edit `backend/teacher-allowlist.mjs` and add the verified email and trusted institution ID to `TEACHER_INSTITUTIONS`. The backend normalizes email addresses and assigns the role after Firebase token verification. Do not set teacher roles or institution IDs from browser code.

## Deployment notes

This is a runnable application foundation, not a turnkey production launch. Before serving real learners, configure Firebase, use HTTPS, review privacy and retention requirements, configure persistent database storage and backups, and validate the deployment environment. SQLite is intended for a single server; multi-instance deployments should use a managed database.
