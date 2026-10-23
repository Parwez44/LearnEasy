// Additional foundational lessons requested for the expanded learning paths.
// Keep these lesson counts in sync with api-client.js and backend/server.mjs.
(() => {
  const additions = {
    'CSS & Responsive Design': [
      ['CSS custom properties and design tokens',
        'A custom property stores a reusable value under a name that begins with two hyphens. Define design tokens on :root for values shared across a site, then read them with var(). A token can also be overridden on a component or theme container, which makes a consistent palette easier to maintain.',
        ':root {\n  --color-brand: #7F00FF;\n  --space-card: 1rem;\n}\n.course-card {\n  border-color: var(--color-brand);\n  padding: var(--space-card);\n}',
        'Create three tokens for a brand color, a surface color, and spacing. Use them in two components, then change one token and observe both components update.'],
      ['Pseudo-classes and interactive states',
        'Pseudo-classes select an element when it is in a state, such as :hover, :focus-visible, :disabled, or :checked. They let the browser expose interaction feedback without adding extra markup. Give keyboard focus a clear outline and ensure the state remains understandable without color alone.',
        '.action:hover { transform: translateY(-1px); }\n.action:focus-visible {\n  outline: 3px solid #7F00FF;\n  outline-offset: 3px;\n}\n.action:disabled { opacity: .55; }',
        'Style a button’s hover, keyboard-focus, and disabled states. Check it with both a mouse and the Tab key, and confirm its label still explains what it does.']
    ],
    'JavaScript Essentials': [
      ['Choose const and let with clear scope',
        'Use const when a binding will not be reassigned and let when it must point to a different value later. Both are block-scoped, so a binding exists only inside the braces where it is declared. A const object can still have its properties changed; const protects the binding, not every nested value.',
        'const course = { title: "CSS" };\ncourse.title = "CSS foundations";\nlet completed = 0;\ncompleted += 1;',
        'Create a const course object and a let lesson counter. Update a property and increment the counter, then explain why neither action reassigns the const binding.'],
      ['Branch with conditions and early returns',
        'An if statement selects behavior based on a true or false condition. Combine related conditions with && and ||, and use strict comparisons to make type differences visible. An early return can handle an invalid or empty case before the main work, reducing deeply nested code.',
        'function progressLabel(percent) {\n  if (percent < 0 || percent > 100) return "Check progress";\n  if (percent === 100) return "Complete";\n  return "In progress";\n}',
        'Write a function that labels a score as complete, in progress, or invalid. Try 0, 45, 100, and a value above 100.'],
      ['Write functions with inputs and return values',
        'A function groups a task behind a name and can accept parameters as inputs. Return a value when another part of the program needs the result; logging a value is not the same as returning it. Small functions with one clear purpose are easier to reuse and test.',
        'function formatLessonCount(count) {\n  return `${count} lessons`;\n}\n\nconst label = formatLessonCount(8);',
        'Write a function that accepts a learner name and returns a greeting string. Call it with two different names and check that the output changes.'],
      ['Read and update page content safely',
        'The DOM represents the current document as objects that JavaScript can inspect and update. querySelector finds the first matching element, while textContent changes its text without treating it as HTML. Use a semantic button for actions and attach an event listener so keyboard activation works naturally.',
        'const status = document.querySelector("#status");\nconst button = document.querySelector("#save");\nbutton.addEventListener("click", () => {\n  status.textContent = "Lesson saved";\n});',
        'Add a button that changes a status message with textContent. Try entering angle brackets in the message and confirm they appear as text, not as new markup.'],
      ['Handle asynchronous work with async and await',
        'A Promise represents a result that may arrive later. An async function always returns a Promise, and await lets code read its resolved value in a familiar sequence. Put risky work in try/catch, check response.ok for HTTP failures, and show a useful loading or recovery state to the learner.',
        'async function loadCourses() {\n  try {\n    const response = await fetch("/api/courses");\n    if (!response.ok) throw new Error("Request failed");\n    return await response.json();\n  } catch (error) {\n    return { error: error.message };\n  }\n}',
        'Adapt the example to show a loading message, handle a failed response, and display the returned course list after the request succeeds.']
    ]
  };

  const frameworkAdditions = {
    'React Essentials': [
      ['State updates and immutable arrays',
        'React state should be treated as a snapshot for the current render. When a state value is an array or object, create a new value instead of changing the existing one in place. Functional updates are useful when the next value depends on the previous value, especially when several updates happen close together.',
        'const [saved, setSaved] = useState([]);\nfunction saveLesson(id) {\n  setSaved(current => [...current, id]);\n}',
        'Build a saved-lessons list. Add an item with a functional update, then prevent duplicate IDs while keeping the previous array unchanged.'],
      ['Build accessible forms in React',
        'A React form can keep field values in state and respond to submit events. Connect each visible label to its input, describe validation errors next to the relevant field, and preserve the learner’s entries when a value is invalid. Prevent the browser’s default form submission when the app handles the result itself.',
        'function NameForm() {\n  const [name, setName] = useState("");\n  return <form onSubmit={event => {\n    event.preventDefault();\n    saveName(name.trim());\n  }}>\n    <label htmlFor="learner-name">Name</label>\n    <input id="learner-name" value={name}\n      onChange={event => setName(event.target.value)} />\n  </form>;\n}',
        'Create a labelled form with one required field. Show a clear error for an empty value and keep the typed value when the learner corrects it.']
    ],
    'Express.js API Development': [
      ['Organize endpoints with Express routers',
        'An Express router groups related endpoints behind a shared path. It keeps route definitions smaller as an API grows and makes middleware placement easier to reason about. Mount a router at a clear prefix, and keep request handling separate from validation and data access.',
        'import express from "express";\nconst router = express.Router();\nrouter.get("/", listCourses);\nrouter.get("/:courseId", getCourse);\napp.use("/api/courses", router);',
        'Create a router for lessons with a list endpoint and a detail endpoint. Mount it under /api/courses/:courseId/lessons and describe which handler owns each route.'],
      ['Validate request data at the boundary',
        'Request data is controlled by the caller, so validate it before using it in business logic or a database query. Check types, required fields, lengths, and allowed values, then return a consistent 400 response with a safe explanation. Validation in the browser improves feedback but does not replace server checks.',
        'function validateTitle(req, res, next) {\n  const title = req.body?.title;\n  if (typeof title !== "string" || !title.trim()) {\n    return res.status(400).json({ error: "title_required" });\n  }\n  req.validatedTitle = title.trim();\n  next();\n}',
        'Add validation for a course title and level. Reject missing titles and unknown levels, and return the same predictable error shape for each invalid request.'],
      ['Protect APIs with authentication middleware',
        'Authentication middleware checks who is making a request before a protected handler runs. A valid identity does not automatically grant access to every record: authorization must also confirm the user’s role or ownership. Keep token verification on the server and never trust a role value sent in the request body.',
        'function requireLearner(req, res, next) {\n  if (!req.user) return res.sendStatus(401);\n  if (req.user.role !== "learner") return res.sendStatus(403);\n  next();\n}\napp.get("/api/progress", requireLearner, getProgress);',
        'Protect a progress route with authentication and ownership checks. Write down the difference between an unauthenticated 401 response and a signed-in user’s 403 response.']
    ],
    'MongoDB Essentials': [
      ['Connect a Node.js app to MongoDB safely',
        'A Node.js service creates a MongoDB client using a connection URI and reuses the connection pool for requests. Load the URI from a server-only environment variable, await the connection before accepting traffic, and close the client during shutdown. Never place credentials in frontend code, logs, or source control.',
        'import { MongoClient } from "mongodb";\nconst client = new MongoClient(process.env.MONGODB_URI);\nawait client.connect();\nconst database = client.db("learneasy");\nconst courses = database.collection("courses");',
        'Sketch a server startup flow that validates MONGODB_URI, connects once, and closes the client on shutdown. Explain what the app should do if the initial connection fails.']
    ]
  };

  for (const [title, units] of Object.entries(additions)) {
    const course = curriculum[title];
    if (course?.levels?.[0]) course.levels[0].units.push(...units);
  }
  for (const [title, units] of Object.entries(frameworkAdditions)) {
    const course = curriculum[title];
    if (course?.levels?.[0]) course.levels[0].units.push(...units);
  }
  for (const [title, course] of Object.entries(curriculum)) {
    const catalogueRow = C.find(row => row[0] === title);
    if (catalogueRow) catalogueRow[3] = course.levels.reduce((sum, level) => sum + level.units.length, 0);
  }

  function syncVideoLanguage() {
    const selected = ['en', 'hi', 'mr'].includes(window.lang) ? window.lang : 'en';
    document.querySelectorAll('iframe.lesson-video').forEach(frame => {
      const match = frame.src.match(/\/embed\/([^?]+)/);
      if (!match) return;
      const target = new URL(`https://www.youtube.com/embed/${match[1]}`);
      target.searchParams.set('hl', selected);
      target.searchParams.set('cc_lang_pref', selected);
      target.searchParams.set('cc_load_policy', '1');
      if (frame.src !== target.href) frame.src = target.href;
    });
  }

  window.addEventListener('learneasy:languagechange', syncVideoLanguage);
  if (window.MutationObserver && document.body) {
    new MutationObserver(syncVideoLanguage).observe(document.body, { childList: true, subtree: true });
  }
  window.setTimeout(syncVideoLanguage, 0);
})();
