// Course levels and lesson content for the LearnEasy preview.
const levelData = {
  'HTML Foundations': {
    video: 'kUMe1FH4CHE', title: 'Learn HTML — Full Tutorial for Beginners', channel: 'freeCodeCamp.org',
    theory: [
      ['HTML gives a web page its structure. Elements such as headings, paragraphs, links, lists, and images describe what each piece of content means. Most elements have an opening tag, content, and a closing tag. Use semantic elements such as <main>, <nav>, and <article> to make the page easier to navigate.', 'Try it: create a page with one <h1>, a paragraph, and a link. Keep headings in a meaningful order.'],
      ['Build more useful documents with semantic structure, forms, and accessible labels. A <label> connected to an input gives the field a clear name. Group related content with sections and use descriptive link text so that the page remains understandable when read out of context.', 'Try it: create a form with a labelled name field, a select menu, and a submit button. Add required only when the field is truly required.'],
      ['Advanced HTML focuses on robust, maintainable patterns: responsive images with srcset, native disclosure widgets, metadata, and progressive enhancement. Choose native elements before custom controls because browsers already provide keyboard and assistive technology behavior for them.', 'Try it: add a <picture> with a fallback image, a <details> disclosure, and a descriptive page title. Check the page using only the keyboard.']
    ]
  },
  'CSS & Responsive Design': {
    video: 'OXGznpKZ_sA', title: 'CSS Tutorial — Full Course for Beginners', channel: 'freeCodeCamp.org',
    theory: [
      ['CSS controls how HTML content looks. Selectors target elements, declarations set properties, and the cascade resolves competing rules. Start with readable type, spacing, and color. Use rem units for scalable text and keep text contrast strong.', 'Try it: change a heading color, add padding to a card, and give the card a subtle border radius.'],
      ['Responsive layouts adapt to different screens. Flexbox arranges items along one axis; Grid handles rows and columns. Media queries are useful when the content needs a different layout, and fluid sizing can reduce unnecessary breakpoints.', 'Try it: make a two-column course card layout with CSS Grid, then switch to one column below 700px.'],
      ['Advanced CSS uses design tokens, container queries, layered cascade strategies, and motion preferences to support larger interfaces. Prefer component-scoped rules and semantic tokens over scattered overrides. Respect prefers-reduced-motion and ensure focus states remain visible.', 'Try it: define theme variables, add a container query to a card, and turn off transitions for reduced-motion users.']
    ]
  },
  'JavaScript Essentials': {
    video: 'PkZNo7MFNFg', title: 'Learn JavaScript — Full Course for Beginners', channel: 'freeCodeCamp.org',
    theory: [
      ['JavaScript adds behavior to a page. Variables hold values, functions package reusable steps, and event listeners respond to actions such as a button click. Use const by default and give variables clear names.', 'Try it: select a button and use addEventListener to show a short message when it is clicked.'],
      ['Intermediate JavaScript combines arrays, objects, loops, and DOM updates to build useful interfaces. Array methods such as map and filter help transform data, while event handlers connect user actions to state changes.', 'Try it: filter a course list by title and update the visible results without reloading the page.'],
      ['Advanced JavaScript involves asynchronous work, modules, error handling, and predictable state. Use async/await for promise-based tasks, handle failure paths explicitly, and avoid exposing secrets in browser code.', 'Try it: fetch public JSON, render a loading state, and show a friendly message if the request fails.']
    ]
  },
  'SQL for Everyone': {
    video: '5OdVJbNCSso', title: 'SQL Full Course for free', channel: 'Bro Code',
    theory: [
      ['SQL is a language for working with relational data. SELECT chooses columns, FROM names the table, and WHERE narrows the rows. Start by reading a query from top to bottom and using clear column names.', 'Try it: SELECT name, city FROM learners WHERE city = "Pune";'],
      ['Intermediate SQL combines tables with JOIN, summarizes rows with GROUP BY, and filters summaries with HAVING. Use explicit join conditions and check whether a join duplicates rows before trusting a total.', 'Try it: join learners to enrollments, then count course enrolments per learner.'],
      ['Advanced SQL uses common table expressions, window functions, indexes, and transactions to express complex analysis safely. Window functions add ranked or running values without collapsing the original rows.', 'Try it: use ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY score DESC) to rank learners in each course.']
    ]
  },
  'Accessible Web Design': {
    video: 'OXGznpKZ_sA', title: 'CSS foundations for accessible interfaces', channel: 'freeCodeCamp.org',
    theory: [
      ['Accessible interfaces start with semantic HTML, readable contrast, descriptive labels, and controls that work with a keyboard. Do not communicate status by color alone; include text or an icon with a label.', 'Try it: add a visible label and clear focus style to a search input.'],
      ['Intermediate accessibility work includes heading structure, focus order, error identification, captions, and responsive zoom. Native buttons and inputs are more reliable than clickable divs. Test the page with keyboard-only navigation.', 'Try it: build a form that associates each error with its field and moves focus to the first invalid field.'],
      ['Advanced inclusive design includes accessible name computation, live-region feedback, reduced motion, and careful use of ARIA. ARIA supplements semantic HTML; it does not replace it. Validate patterns with representative users and assistive technologies.', 'Try it: add a polite live region for save feedback and confirm it does not interrupt the user.']
    ]
  },
  'Digital Skills Starter': {
    video: 'kUMe1FH4CHE', title: 'A beginner-friendly introduction to web pages', channel: 'freeCodeCamp.org',
    theory: [
      ['Digital confidence grows through small, repeatable actions: navigating a page, using search, recognizing links, and saving work safely. A web page is a document shown in a browser, and its links connect information.', 'Try it: open a learning page, find its main heading, and use the browser back button to return.'],
      ['Build productive habits by organizing files, using descriptive names, comparing sources, and protecting personal information. Check the page address before entering sensitive details and use a password manager where available.', 'Try it: create a folder for a course and save a notes file with a descriptive name.'],
      ['Advanced digital fluency includes evaluating source credibility, privacy settings, accessible collaboration, and structured problem solving. Verify important claims against primary sources and avoid sharing private learner records in public spaces.', 'Try it: compare a scheme summary with its official source and note the date the eligibility details were last checked.']
    ]
  }
};
let selectedLevel = 0;
function detail(title) {
  const course = C.find(item => item[0] === title) || C[0];
  const data = levelData[course[0]] || levelData['HTML Foundations'];
  const levelNames = ['Beginner', 'Intermediate', 'Advanced'];
  const theory = data.theory[selectedLevel];
  const key = `${course[0]}::${levelNames[selectedLevel]}`;
  const done = Number(progress[key] || 0);
  const lessons = selectedLevel + 3;
  return `<section class="pagehero"><div class="wrap"><div class="saas-kicker"><span class="tag">COURSE PATH</span><span>LearnEasy Academy</span><span>·</span><span>${course[2]}</span></div><h1 style="margin-top:17px">${course[0]}</h1><p>${course[5]} A structured path with clear theory, video instruction, and practice at every level.</p><div class="actions"><button class="btn primary" onclick="completeLevel('${key.replaceAll("'", "\\'")}')">${done ? 'Continue this level' : 'Start this level'} →</button><span class="saas-kicker">${course[3]} lessons · English subtitles available</span></div></div></section><section class="section"><div class="wrap"><div class="level-label">CHOOSE YOUR LEVEL</div><div class="levelTabs" role="tablist" aria-label="Course level">${levelNames.map((name,i)=>`<button class="levelTab ${i===selectedLevel?'active':''}" role="tab" aria-selected="${i===selectedLevel}" onclick="chooseLevel(${i})">${name}<span style="display:block;font-size:11px;font-weight:500;opacity:.8">${['Start here','Build confidence','Go deeper'][i]}</span></button>`).join('')}</div><div class="learning-shell"><aside class="card learning-outline"><div class="eyebrow">${levelNames[selectedLevel].toUpperCase()} PATH</div><h3>What you’ll learn</h3><div class="lesson-row current">01　${['Core ideas','Build the pattern','Design for scale'][selectedLevel]}</div><div class="lesson-row">02　Guided example</div><div class="lesson-row">03　Practice and reflect</div>${selectedLevel>0?'<div class="lesson-row">04　Project challenge</div>':''}<div style="margin-top:18px"><span class="tag">${done?done+'% complete':'Ready to begin'}</span><div class="bar" style="margin-top:12px"><i style="width:${done}%"></i></div></div></aside><div><div class="lesson-layout"><article class="theory-card"><span class="tag">THEORY · LESSON 01</span><h2 style="font-size:1.7rem;margin-top:15px">${theory[0].split('.')[0]}.</h2><p>${theory[0]}</p><h3>Try this</h3><p>${theory[1]}</p><div class="panel" style="padding:17px;margin-top:20px"><b>Learning objective</b><p style="margin:6px 0 0">Understand the core ideas, recognize the pattern, and apply it in a small practice task.</p></div><button class="btn primary" style="margin-top:19px" onclick="completeLevel('${key.replaceAll("'", "\\'")}')">Mark lesson complete ✓</button></article><article class="theory-card"><span class="tag">VIDEO LESSON</span><h3 style="margin-top:14px">${data.title}</h3><p>Video by ${data.channel}. Captions are available in the player settings.</p><iframe class="lesson-video" src="https://www.youtube-nocookie.com/embed/${data.video}?cc_load_policy=1" title="${data.title}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe><a class="btn secondary small" style="margin-top:13px" href="https://www.youtube.com/watch?v=${data.video}" target="_blank" rel="noreferrer">Watch on YouTube ↗</a></article></div><div class="card" style="margin-top:18px"><b>Next up</b><p style="margin:5px 0 0">Use the guided example, then practice the concept in a short activity. Take your time—your learning path stays here in this browser preview.</p></div></div></div></div></section>`;
}
function chooseLevel(level) { selectedLevel = level; render(); window.scrollTo({top:0,behavior:'smooth'}); }
function completeLevel() { msg('Sign in to save lesson progress to your account.'); }
window.detail = detail;
window.chooseLevel = chooseLevel;
window.completeLevel = completeLevel;
window.addEventListener('hashchange', () => { selectedLevel = 0; render(); });
