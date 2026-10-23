import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createContext, runInContext } from 'node:vm';
import { COURSES, Store } from './server.mjs';

const projectRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const frontendRoot=resolve(projectRoot,'frontend');
const root=existsSync(frontendRoot)?frontendRoot:projectRoot;
const read=async name=>{
  if(name==='index.html'&&existsSync(resolve(root,'src','App.js'))){
    const files=await Promise.all([
      readFile(resolve(root,'index.html'),'utf8'),
      readFile(resolve(root,'src','App.js'),'utf8'),
      readFile(resolve(root,'public','legacy-app.js'),'utf8'),
      readFile(resolve(root,'public','dashboard.js'),'utf8')
    ]);
    return files.join('\n');
  }
  for(const candidate of [resolve(root,name),resolve(root,'public',name),resolve(root,'src','styles',name),resolve(root,'src',name)]){
    if(existsSync(candidate))return readFile(candidate,'utf8');
  }
  throw new Error(`LearnEasy test file not found: ${name}`);
};

test('LearnEasy front-end feature wiring and core interactions',async t=>{
  const [index,practice,platform,locale,localeComplete,curriculum,api,expanded,config,styles,framework,courseStyles]=await Promise.all(['index.html','practice-enhancements.js','platform-features.js','locale.js','locale-complete.js','course-curriculum.js','api-client.js','expanded-curriculum.js','firebase-config.js','platform-features.css','framework-curriculum.js','course-enhancements.css'].map(read));
  await t.test('React mounts the preserved pages and listens for route renders',async()=>{
    const appSource=await read('App.js'),listeners={},effects=[];let currentState;
    const rootElement={},window={LEARNEASY_RENDERED_HTML:'<main>LearnEasy</main>',routeParts:()=>({path:'practice'}),addEventListener:(name,fn)=>{listeners[name]=fn;},removeEventListener(){},localizePage(){},refreshPlatformFeatures(){},refreshLearnEasyDashboard(){},runCode(){},renderPracticeStudio(){}};
    const React={Fragment:'fragment',createElement:(type,props,...children)=>({type,props:props||{},children}),useState(initial){currentState=typeof initial==='function'?initial():initial;return[currentState,next=>{currentState=typeof next==='function'?next(currentState):next;}];},useLayoutEffect:effect=>effects.push(effect)};
    const ReactDOM={createRoot(element){assert.equal(element,rootElement);return{render(element){this.element=element;}};}};window.ReactDOM=ReactDOM;
    runInContext(appSource,createContext({window,document:{getElementById:()=>rootElement,createElement:()=>({set innerHTML(_value){},content:{childNodes:[],querySelector:()=>null}}),querySelector:()=>null,querySelectorAll:()=>[]},React,ReactDOM}));
    assert.ok(window.LEARNEASY_REACT_ROOT);assert.equal(typeof window.LEARNEASY_REACT_ROOT.element.type,'function');
    const tree=window.LEARNEASY_REACT_ROOT.element.type();effects.forEach(effect=>effect());
    assert.equal(tree.type,'fragment');assert.equal(tree.children[0].props.className,'skip-link');assert.equal(tree.children[1].props.id,'app-content');
    window.LEARNEASY_RENDERED_HTML='<main>Updated route</main>';listeners['learneasy:render']();assert.equal(currentState.revision,2);
  });
  await t.test('dashboard Courses navigation keeps the catalogue inside the dashboard workspace',()=>{
    assert.match(index,/\['▤','Courses','\/courses'\]/,'teacher Courses navigation target should stay unchanged');
    assert.match(index,/function dashboardCourses\(\)\{return dashboardContentPage\(coursesPage\(\),'courses','Courses'\)\}/,'course catalogue should render inside the dashboard shell');
    assert.match(index,/path==='courses'\)content=window\.LEARNEASY_STANDALONE==='courses'\?coursesPage\(\):dashboardCourses\(\)/,'the courses route should use the dashboard workspace unless opened from the navbar');
    assert.match(index,/function dashboardContentPage\(content,active,section[\s\S]*?dashSidebar\(teacher,active\)[\s\S]*?workspaceHeader\(teacher,section\)/,'dashboard pages should share the dashboard sidebar and header');
  });
  await t.test('dashboard destinations stay inside the workspace and retain active navigation',()=>{
    for(const route of ['practice','certificates','careers']){
      assert.match(index,new RegExp(`path==='${route}'[^\\n]*dashboardContentPage`),`${route} should use the dashboard workspace`);
    }
    assert.match(index,/path\.startsWith\('course\/'\)\)content=dashboardContentPage\(detail\(path\.slice\(7\)\),'courses','Course'\)/,'course lessons should remain in the dashboard workspace');
    assert.match(index,/query==='students'\?'students':query==='activity'\?'activity':'overview'/,'teacher submenu routes should select the matching dashboard item');
    assert.match(index,/href="#\$\{x\[2\]\}"/,'dashboard navigation destinations should remain unchanged');
  });
  await t.test('account details edit the saved certificate name inside the dashboard',()=>{
    assert.match(index,/\['◎','Account','\/account'\]/,'account navigation should be available in the dashboard');
    assert.match(index,/function accountPage\(\)[\s\S]*?user\?\.email[\s\S]*?Name on certificates/,'the account page should show the signed-in email and certificate name');
    assert.match(index,/window\.saveLearnEasyAccountName=async event[\s\S]*?request\('\/api\/profile'/,'the name form should save through the authenticated profile API');
    assert.match(index,/path==='account'\)content=dashboardContentPage\(accountPage\(\),'account','Account'\)/,'the account page should remain inside the dashboard shell');
    assert.match(platform,/state\.profile\?\.display_name\|\|state\.user\.displayName/,'certificates should use the saved name and fall back to the Google account name');
    return read('dashboard.css').then(css=>{assert.match(css,/\.account-name-field\{display:grid;gap:8px/);assert.match(css,/\.account-name-field input\{display:block;width:100%/);});
  });
  await t.test('switching accounts ignores a late profile response from the previous login',async()=>{
    const authSource=await read('firebase-client.js'),listeners={},pending=new Map(),events=[];
    const window={LEARNEASY_FIREBASE_CONFIG:{},addEventListener:(name,fn)=>{listeners[name]=fn;},dispatchEvent:event=>{events.push(event.type);return listeners[event.type]?.(event);},render(){}};
    const fetch=(_url,options)=>new Promise(resolve=>pending.set(options.headers.authorization,resolve));
    runInContext(authSource,createContext({window,location:{origin:'http://localhost'},fetch,Event:class{constructor(type){this.type=type;}}}));
    await new Promise(resolve=>setImmediate(resolve));
    const state=window.LEARNEASY_AUTH.state;
    const start=async uid=>{state.user={uid,getIdToken:async()=>uid};window.dispatchEvent({type:'le-auth-change'});for(let attempt=0;attempt<10&&!pending.has(`Bearer ${uid}`);attempt++)await new Promise(resolve=>setImmediate(resolve));assert.ok(pending.has(`Bearer ${uid}`),`profile request for ${uid} should start`);};
    await start('learner-one');await start('teacher-two');
    pending.get('Bearer teacher-two')({ok:true,json:async()=>({user:{uid:'teacher-two',role:'teacher'}})});
    await new Promise(resolve=>setImmediate(resolve));
    pending.get('Bearer learner-one')({ok:true,json:async()=>({user:{uid:'learner-one',role:'learner'}})});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(state.profile.uid,'teacher-two');assert.equal(state.profile.role,'teacher');assert.equal(state.profileLoading,false);
  });
  await t.test('practice studio includes sandboxed HTML, CSS, JavaScript, and local SQL',()=>{
    assert.match(index,/practice-enhancements\.js/);assert.match(practice,/html:\[/);assert.match(practice,/css:\[/);assert.match(practice,/js:\[/);assert.match(practice,/sql:\[/);assert.match(practice,/sandbox="allow-scripts"/);assert.match(practice,/sql\.js\.org\/dist\/sql-wasm\.js/);assert.match(practice,/locateFile:file=>`https:\/\/sql\.js\.org\/dist\//);
  });
  await t.test('practice preview runs the current editor text and shows friendly error hints',async()=>{
    const handlers={},ids={},makeElement=()=>({value:'',textContent:'',innerHTML:'',hidden:false,dataset:{},classList:{toggle(){}},addEventListener(name,fn){this.handlers||={};this.handlers[name]=fn;},setAttribute(){},replaceChildren(){},append(){}});
    const section=makeElement(),tabs=['html','css','js','sql'].map(mode=>Object.assign(makeElement(),{dataset:{mode}}));
    for(const id of ['practice-code','practice-title','practice-subtitle','practice-key','practice-run','practice-reset','practice-frame','result-status','sql-results','practice-hint'])ids[`#${id}`]=makeElement();
    ids['#practice-frame'].contentWindow={};
    const document={documentElement:{lang:'en'},querySelector(selector){return selector.startsWith('#main-content')?section:ids[selector]||null;},querySelectorAll(selector){return selector==='.practice-tab'?tabs:[];},createElement(){return makeElement();},head:{append(){}}};
    const errors=[],window={lang:'en',addEventListener(name,fn){handlers[name]=fn;}},context=createContext({window,document,location:{hash:'#/practice'},sessionStorage:{getItem(){return null;},setItem(){}},console:{error(...args){errors.push(args);}}});
    runInContext(practice,context);window.renderPracticeStudio();
    const editor=ids['#practice-code'],frame=ids['#practice-frame'],runButton=ids['#practice-run'];
    editor.value='<main><h1>Custom learner output</h1><p>Typed just now</p></main>';editor.handlers.input();await runButton.handlers.click();
    assert.match(frame.srcdoc,/Custom learner output/);assert.doesNotMatch(frame.srcdoc,/My first page/,'preview must not reuse the original HTML starter after an edit');
    tabs[1].handlers.click();editor.value='body { background: rgb(10, 20, 30); }';editor.handlers.input();await runButton.handlers.click();assert.match(frame.srcdoc,/rgb\(10, 20, 30\)/,'preview CSS must come from the current editor');
    tabs[2].handlers.click();editor.value="document.body.innerHTML = '<h1>Typed JavaScript result</h1>';";editor.handlers.input();await runButton.handlers.click();assert.match(frame.srcdoc,/Typed JavaScript result/,'preview JavaScript must come from the current editor');
    tabs[0].handlers.click();editor.value='<p>Missing close';await runButton.handlers.click();
    assert.equal(ids['#practice-hint'].hidden,false);assert.match(ids['#practice-hint'].innerHTML,/missing its closing/i);assert.ok(errors.length>0,'raw error details should remain in the developer console');
  });
  await t.test('the SQL lesson data and browser SQLite statements execute',()=>{
    const db=new DatabaseSync(':memory:');try{db.exec("CREATE TABLE learners (id INTEGER PRIMARY KEY, name TEXT, skill TEXT, city TEXT); INSERT INTO learners (name,skill,city) VALUES ('Asha','HTML','Pune'),('Kabir','CSS','Mumbai'),('Meera','JavaScript','Pune'),('Dev','SQL','Nagpur');");const rows=db.prepare("SELECT name, skill FROM learners WHERE city='Pune' ORDER BY name").all().map(row=>({...row}));assert.deepEqual(rows,[{name:'Asha',skill:'HTML'},{name:'Meera',skill:'JavaScript'}]);}finally{db.close();}
  });
  await t.test('common code mistakes have Hindi and Marathi explanations',()=>{
    assert.match(practice,/const translations =/);assert.match(practice,/यह पंक्ति पूरी होने से पहले/);assert.match(practice,/ही ओळ पूर्ण होण्यापूर्वी/);const rules=practice.match(/\n\s*\[\//g)||[];assert.ok(rules.length>=30,`Expected at least 30 friendly error mappings, got ${rules.length}`);
  });
  await t.test('missing HTML closing tags are detected and explained in Hindi and Marathi',()=>{
    const start=practice.indexOf('  function findTagEnd'),end=practice.indexOf('  function hint(',start),context=createContext({});assert.ok(start>=0&&end>start);runInContext(practice.slice(start,end),context);
    assert.equal(runInContext("findHtmlMarkupError('<p>A paragraph without its closing tag')",context),'HTML_MISSING_CLOSING_TAG:p');
    assert.equal(runInContext("findHtmlMarkupError('<main><h1>Title</h1><p>Done</p></main>')",context),null);
    assert.match(practice,/आपने \$\{open\} tag बंद करना भूल गए/);assert.match(practice,/तुम्ही \$\{open\} tag बंद करायला विसरलात/);
  });
  await t.test('Hindi tutorials, trilingual labels, and voice commands are wired',()=>{
    for(const id of ['E3ByCRqE7Lo','u5-K_ua9sOw','hKB-YGF14SY','blkZ6APzT8Q'])assert.ok(curriculum.includes(id),`Missing Hindi tutorial ${id}`);assert.match(locale,/hi:/);assert.match(locale,/mr:/);assert.match(platform,/SpeechRecognition/);assert.match(platform,/hi-IN/);assert.match(platform,/mr-IN/);assert.match(platform,/next\\s\+lesson/);assert.match(platform,/run\\s\+/);assert.match(platform,/window\.nextCurriculumUnit\(\)/);assert.match(platform,/practice-run/);
  });
  await t.test('voice commands reach dashboard sections and activate named controls',async()=>{
    const start=platform.indexOf('  const SPEECH_LANG='),end=platform.indexOf('  window.LEARNEASY_VOICE_COMMAND=voiceCommands;',start)+'  window.LEARNEASY_VOICE_COMMAND=voiceCommands;'.length;
    assert.ok(start>=0&&end>start);let clicked=0,selected='',searched='';
    const download={textContent:'Download certificate',click(){clicked++;},getAttribute(){return null;},disabled:false,hidden:false};
    const learnerSearch={value:'',dispatchEvent(){searched=this.value;}};
    const statusSelect={value:'all',options:[{textContent:'All statuses',value:'all'},{textContent:'Completed',value:'completed'}],dispatchEvent(){selected=this.value;}};
    const location={hash:'#/teacher'};
    const window={lang:'en',msg(){},routeParts(){const raw=location.hash.slice(2).split('?');return{path:raw[0],query:raw[1]||''};},LEARNEASY_AUTH:{state:{profile:{role:'teacher'}}}};
    const document={body:{classList:{toggle(){},contains(){return false;}}},documentElement:{classList:{toggle(){}}},querySelector(){return learnerSearch;},querySelectorAll(selector){return selector==='select'?[statusSelect]:[download];}};
    const context=createContext({window,document,location,history:{back(){}},localStorage:{getItem(){return null;}},setTimeout(){},Event:class{},voiceLanguage:()=> 'en',voiceActionMessage:()=>'',announceVoiceAction(){},saveAccessibilityPreferences(){}});
    runInContext(platform.slice(start,end),context);
    assert.equal(window.LEARNEASY_VOICE_COMMAND('my students'),true);assert.equal(location.hash,'#/teacher?students');
    location.hash='#/teacher';assert.equal(window.LEARNEASY_VOICE_COMMAND('activity'),true);assert.equal(location.hash,'#/teacher?activity');
    assert.equal(window.LEARNEASY_VOICE_COMMAND('click download certificate'),true);assert.equal(clicked,1);
    assert.equal(window.LEARNEASY_VOICE_COMMAND('choose completed'),true);assert.equal(selected,'completed');
    location.hash='#/teacher';assert.equal(window.LEARNEASY_VOICE_COMMAND('search students for Asha'),true);assert.equal(searched,'asha');
    assert.equal(window.LEARNEASY_VOICE_COMMAND('my learning'),true);assert.equal(location.hash,'#/courses');
    assert.equal(window.LEARNEASY_VOICE_COMMAND('accessibility page'),true);assert.equal(location.hash,'#/accessibility');
    assert.equal(window.LEARNEASY_VOICE_COMMAND('dashboard'),true);assert.equal(location.hash,'#/teacher','teachers should be sent to their own dashboard');
    assert.equal(window.LEARNEASY_VOICE_COMMAND('privacy'),true);assert.equal(location.hash,'#/privacy');
  });
  await t.test('all ten course tracks have matching beginner, intermediate, and advanced lesson totals',()=>{
    const additional={'css-responsive-design':[8,12,16],'javascript-essentials':[11,12,16],'react-essentials':[8,12,16],'express-api-development':[9,12,16],'mongodb-essentials':[7,12,16]};
    assert.equal(COURSES.length,10);for(const course of COURSES){const expected=['accessible-web-design','digital-skills-starter'].includes(course.id)?[3,3,3]:additional[course.id]||[6,12,16];assert.deepEqual(course.levels,expected,`${course.id} must match its displayed curriculum`);}assert.match(expanded,/const desired=\[6,12,16\]\[levelIndex\]/);assert.match(curriculum,/completed\.has\(i\+1\)/);
  });
  await t.test('the assembled curriculum actually renders 6, 12, and 16 lessons for every course',async()=>{
    const [core,frameworkTracks,extras,courseAdditions]=await Promise.all([read('course-curriculum.js'),read('framework-curriculum.js'),read('expanded-curriculum.js'),read('course-additions.js')]);
    const context=createContext({window:{addEventListener(){},setTimeout(){}},document:{querySelector(){return {scrollIntoView(){}}},querySelectorAll(){return []}},location:{hash:'#/'},render(){},scrollTo(){},msg(){},localStorage:{getItem(){return '{}'},setItem(){}},console});
    runInContext(`const C=${JSON.stringify(COURSES.map(course=>[course.title,'Beginner','Self-paced',34,'','']))};let progress={};let selectedLevel=0;`,context);
    runInContext(core,context);runInContext(frameworkTracks,context);runInContext(extras,context);runInContext(courseAdditions,context);
    const counts=JSON.parse(JSON.stringify(runInContext(`Object.entries(curriculum).map(([title,data])=>[title,...data.levels.map(level=>level.units.length)])`,context)));
    const addedCounts={'CSS & Responsive Design':[8,12,16],'JavaScript Essentials':[11,12,16],'React Essentials':[8,12,16],'Express.js API Development':[9,12,16],'MongoDB Essentials':[7,12,16]};
    assert.equal(counts.length,10);for(const [title,...levels] of counts){const expected=['Accessible Web Design','Digital Skills Starter'].includes(title)?[3,3,3]:addedCounts[title]||[6,12,16];assert.deepEqual(levels,expected,`${title} curriculum does not match its API lesson limits`);}
    for(const title of ['React Essentials','Node.js Backend Development','Express.js API Development','MongoDB Essentials']){
      const track=JSON.parse(JSON.stringify(runInContext(`curriculum[${JSON.stringify(title)}]`,context)));
      for(const level of track.levels){assert.equal(new Set(level.units.map(unit=>unit[0])).size,level.units.length,`${title} has duplicate lesson titles`);for(const unit of level.units){assert.ok(unit[1].length>200,`${title}: ${unit[0]} needs substantial theory`);assert.ok(unit[2].length>30,`${title}: ${unit[0]} needs a guided example`);assert.ok(unit[3].length>70,`${title}: ${unit[0]} needs a practice task`);}}
    }
    for(const course of COURSES)for(let level=0;level<3;level++){const html=runInContext(`selectedLevel=${level};curriculumUnit=0;detail(${JSON.stringify(course.title)})`,context);assert.match(html,/<small>THEORY<\/small>/,`${course.title} level ${level+1} is missing theory`);assert.match(html,/<div class="video-shell" data-video-course="/,`${course.title} level ${level+1} is missing its video player`);assert.match(html,/href="https:\/\/www\.youtube\.com\/watch\?v=[\w-]+"/,`${course.title} level ${level+1} is missing its YouTube fallback link`);assert.match(html,/GUIDED EXAMPLE/);assert.match(html,/PUT IT INTO PRACTICE/);assert.doesNotMatch(html,/&start=\$\{/);if(course.id==='html-foundations'&&level===0)assert.match(html,/&lt;html&gt;/,'HTML markup in theory notes should display as text');}
  });
  await t.test('each level certificate item stays locked until all lessons are complete',async()=>{
    const [core,frameworkTracks,extras,courseAdditions]=await Promise.all(['course-curriculum.js','framework-curriculum.js','expanded-curriculum.js','course-additions.js'].map(read));
    const window={addEventListener(){},setTimeout(){}};let completed=[];window.completedLearnEasyLessons=()=>completed;
    const context=createContext({window,document:{querySelector(){return {scrollIntoView(){}}},querySelectorAll(){return []}},location:{hash:'#/'},render(){},scrollTo(){},msg(){},localStorage:{getItem(){return '{}'},setItem(){}}});
    runInContext(`const C=${JSON.stringify(COURSES.map(course=>[course.title,'Beginner','Self-paced',34,'','']))};let progress={};let selectedLevel=0;`,context);runInContext(core,context);runInContext(frameworkTracks,context);runInContext(extras,context);runInContext(courseAdditions,context);
    for(const course of COURSES)for(let level=0;level<3;level++){
      completed=[];let html=runInContext(`selectedLevel=${level};curriculumUnit=0;detail(${JSON.stringify(course.title)})`,context);
      assert.match(html,/certificate-unit locked[^>]* disabled title=/,`${course.title} level ${level+1} certificate should begin locked`);
      completed=Array.from({length:course.levels[level]},(_,i)=>i+1);html=runInContext(`detail(${JSON.stringify(course.title)})`,context);
      assert.match(html,/certificate-unit unlocked[^>]* onclick="location\.hash='#\/certificates'"/,`${course.title} level ${level+1} certificate should open after completion`);
    }
  });
  await t.test('new full-stack courses show technology marks across the homepage and personal progress UI',()=>{
    for(const title of ['React Essentials','Node.js Backend Development','Express.js API Development','MongoDB Essentials']){assert.match(index,new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));assert.ok(framework.includes(title));}
    for(const token of ['react-logo','node-logo','express-logo','mongodb-logo']){assert.match(curriculum,new RegExp(token));assert.match(courseStyles,new RegExp(token));}
    assert.match(index,/home-tech-grid/);assert.match(index,/home-learning-feature/);assert.doesNotMatch(index,/class="cards home-course-cards"/);assert.match(index,/framework-curriculum\.js/);assert.match(api,/mongodb-essentials/);
  });
  await t.test('accessibility controls, keyboard focus, and skip navigation are present',()=>{
    assert.match(index,/font\(-1\)/);assert.match(index,/classList\.toggle\('high'\)/);assert.match(index,/classList\.toggle\('dys'\)/);assert.match(platform,/skip-link/);assert.match(platform,/Escape/);assert.match(platform,/large-controls/);assert.match(platform,/LEaccessibilityPreferences/);assert.match(platform,/voice-language/);assert.match(platform,/role="combobox"/);assert.match(platform,/role="listbox"/);assert.match(platform,/ArrowDown/);assert.match(platform,/Stop listening/);assert.match(styles,/\.voice-language-options\[hidden\]/);assert.match(styles,/prefers-reduced-motion/);
  });
  await t.test('language switching restores original text and keeps backend URLs deployable',()=>{
    assert.match(locale,/originalText = new WeakMap/);assert.match(locale,/document\.createTreeWalker\(document\.body/);assert.match(locale,/Object\.assign\(words\.hi/);assert.match(locale,/Object\.assign\(words\.mr/);assert.match(config,/LEARNEASY_API_URL = ''/);assert.doesNotMatch(config,/http:\/\/127\.0\.0\.1/);
    const translated={nodeValue:'Home',parentElement:{closest(){return null}}},code={nodeValue:'Home',parentElement:{closest(selector){return selector.includes('code')?'code':null}}},nodes=[translated,code];
    const document={body:{},documentElement:{lang:'en'},createTreeWalker(){let index=-1;return {currentNode:null,nextNode(){index++;this.currentNode=nodes[index]||null;return !!this.currentNode;}};},querySelectorAll(){return [];}};
    const context=createContext({window:{addEventListener(){}},document,NodeFilter:{SHOW_TEXT:4}});runInContext("let lang='hi';",context);runInContext(locale,context);assert.equal(translated.nodeValue,'होम');assert.equal(code.nodeValue,'Home');runInContext("lang='mr';window.localizePage();",context);assert.equal(translated.nodeValue,'मुख्यपृष्ठ');runInContext("lang='en';window.localizePage();",context);assert.equal(translated.nodeValue,'Home');
  });
  await t.test('homepage heading uses the selected language and course paragraphs use the translation fallback',async()=>{
    let flush;const headingA={textContent:'Start with a skill.',getAttribute(){return 'Start with a skill.';}},headingB={textContent:'Go wherever it takes you.',getAttribute(){return 'Go wherever it takes you.';}};
    const courseText={nodeValue:'A complete lesson paragraph with ideas that have no built-in translation.',parentElement:{closest(selector){if(selector.includes('[data-no-translate]')||selector.includes('code'))return null;if(selector.includes('.course-summary,.learning-outline,.lesson-main'))return {};return null;}}};
    const document={body:{},documentElement:{lang:'en'},createTreeWalker(){let index=-1;return{currentNode:null,nextNode(){index++;this.currentNode=[courseText][index]||null;return !!this.currentNode;}};},querySelectorAll(selector){if(selector==='[data-translate]')return[headingA,headingB];return[];}};
    const context=createContext({window:{addEventListener(){}},document,NodeFilter:{SHOW_TEXT:4},URLSearchParams,setTimeout(callback){flush=callback;},fetch:async url=>{const params=new URL(url).searchParams,language=params.get('tl');return{ok:true,json:async()=>[params.getAll('q').map(source=>[[`${language}:${source}`,source]])]};}});
    runInContext("let lang='hi';",context);runInContext(locale,context);
    assert.equal(headingA.textContent,'एक कौशल से शुरुआत करें।');assert.equal(headingB.textContent,'देखें यह आपको कहाँ तक ले जाता है।');await flush();assert.equal(courseText.nodeValue,'hi:A complete lesson paragraph with ideas that have no built-in translation.');
    runInContext("lang='mr';window.localizePage();",context);await flush();assert.equal(courseText.nodeValue,'mr:A complete lesson paragraph with ideas that have no built-in translation.');
    runInContext(localeComplete,context);assert.equal(context.window.LEARNEASY_WORDS.hi['Completed'],'पूरा हुआ');assert.equal(context.window.LEARNEASY_WORDS.mr['On track'],'योग्य दिशेने');
  });
  await t.test('home learning feature section translates all its copy into Hindi and Marathi',()=>{
    const strings=['A PATH THAT MEETS YOU WHERE YOU ARE','Learn it.','Try it. Make it yours.','Every step connects understanding to real practice, with room to move at your own pace.','Learn with clarity','Short, focused lessons with helpful examples.','Practice as you go','Try ideas in a safe space and learn by doing.','See your progress','Keep track of each step in your own journey.','Find your learning path','Learn','Practice','Progress'];
    const context=createContext({window:{LEARNEASY_WORDS:{hi:{},mr:{}}},document:{body:{},documentElement:{lang:'en'}}});
    runInContext(localeComplete,context);
    for(const text of strings)assert.ok(index.includes(text),`Home learning section is missing expected copy: ${text}`);
    for(const language of ['hi','mr'])for(const text of strings)assert.notEqual(context.window.translateLearnEasyText(text,language),text,`${language} is missing a translation for: ${text}`);
    assert.equal(context.window.translateLearnEasyText('Try it. Make it yours.','hi'),'अभ्यास करें। इसे अपना बनाएँ।');
    assert.equal(context.window.translateLearnEasyText('Try it. Make it yours.','mr'),'सराव करा. ते आपलेसे करा.');
  });
  await t.test('application errors are logged to the console instead of shown on pages',async()=>{
    const [firebase,features,practice,app,practiceStyles]=await Promise.all(['firebase-client.js','platform-features.js','practice-enhancements.js','App.js','practice-enhancements.css'].map(read));
    assert.match(api,/console\.error\('Could not load the saved study track:'/);assert.match(api,/function showDashboardError\(path,error\)\{console\.error/);assert.doesNotMatch(api,/Your account data could not be loaded|role="alert"/);
    assert.match(firebase,/console\.error\('Google sign-in failed:'/);assert.match(features,/console\.error\('Could not load learner certificates:'/);assert.doesNotMatch(features,/Could not load your certificates/);
    assert.match(practice,/function notifyError\(raw,line\)\{console\.error/);assert.match(practice,/id="practice-hint"[^>]*role="status"/);assert.doesNotMatch(practice,/id="practice-error"|class="error-panel"/);assert.doesNotMatch(practiceStyles,/\.error-panel/);
    assert.match(app,/console\.error\('LearnEasy could not start/);assert.doesNotMatch(app,/<p role="alert">LearnEasy could not start/);
  });
  await t.test('regional careers and schemes link to official service portals',()=>{
    for(const href of ['swavlambancard.gov.in','divyangjanid.indianrail.gov.in','divyangsahayak.maharashtra.gov.in/site/new-schemes','sjsa.maharashtra.gov.in/en/service/special-assistance-schemes','depwd.maharashtra.gov.in/en/scheme/2-post-matric','pmdaksh.depwd.gov.in/login','www.alimco.in'])assert.ok(platform.includes(href),`Missing official resource ${href}`);
    assert.match(platform,/PUNE & DISTRICTS/);assert.match(platform,/mobility|wheelchair/i);assert.match(platform,/artificial limbs/i);assert.match(platform,/physiotherapy/i);
  });
  await t.test('account-backed lesson completion, live certificates, and educator details connect to the API',()=>{
    assert.match(api,/window\.completeCourseUnit/);assert.match(api,/\/api\/progress\/\$\{courseId\}\/\$\{level\}\/\$\{lesson\}/);assert.match(platform,/\/api\/certificates/);assert.match(platform,/printLearnEasyCertificate/);assert.match(api,/needsSupport/);assert.match(api,/x\.averageProgress===100\?'Completed':x\.needsSupport\?'Check in':'On track'/);assert.match(api,/completedLessons\.join/);
  });
  await t.test('repeated lesson-completion clicks cannot advance past an unsaved lesson',async()=>{
    const uid='learner-ui',course=COURSES.find(x=>x.id==='accessible-web-design'),store=new Store(':memory:');store.upsertUser({uid,email:'learner-ui@example.test',name:'Learner UI',role:'learner'});
    let releaseRead,signalRead,released=false;const readGate=new Promise(resolve=>releaseRead=()=>{released=true;resolve();}),readStarted=new Promise(resolve=>signalRead=resolve),buttons=['Start this level →','Mark lesson complete ✓'].map(idleLabel=>({disabled:false,dataset:{idleLabel},textContent:idleLabel,setAttribute(){}}));
    const browser={};const context=createContext(browser);context.window=context;context.document={querySelectorAll(){return buttons;}};context.location={hash:'#/course/Accessible%20Web%20Design'};context.msg=()=>{};context.render=()=>{};context.addEventListener=()=>{};context.setLearnEasyProgress=()=>{};context.resetLearnEasyProgress=()=>{};
    context.LEARNEASY_AUTH={state:{user:{uid}},async request(path,options={}){if(path==='/api/progress'&&!options.method){const snapshot=store.getProgress(uid);if(!released){signalRead();await readGate;}return{progress:snapshot};}const match=path.match(/^\/api\/progress\/([^/]+)\/([^/]+)\/(\d+)$/);if(match&&options.method==='PUT')return store.markLesson(uid,COURSES.find(x=>x.id===match[1]),match[2],Number(match[3]));throw new Error(`Unexpected request: ${path}`);}};
    try{
      runInContext('let curriculumUnit=0;let selectedLevel=0;',context);runInContext(api,context);
      const first=context.completeCourseUnit('Accessible Web Design::Beginner');await readStarted;assert.ok(buttons.every(button=>button.disabled));const duplicate=context.completeCourseUnit('Accessible Web Design::Beginner');await new Promise(resolve=>setImmediate(resolve));releaseRead();await Promise.all([first,duplicate]);
      assert.deepEqual(store.courseProgress(uid,course).levels[0].completedLessons,[1]);assert.equal(runInContext('curriculumUnit',context),1);assert.ok(buttons.every(button=>!button.disabled));
      for(let level=0;level<3;level++){
        if(level>0)runInContext(`selectedLevel=${level};curriculumUnit=0;`,context);
        for(let lesson=level===0?2:1;lesson<=3;lesson++){
          await context.completeCourseUnit(`Accessible Web Design::${['Beginner','Intermediate','Advanced'][level]}`);
          assert.ok(store.getProgress(uid).find(row=>row.courseId===course.id&&row.level===['beginner','intermediate','advanced'][level])?.completedLessons.includes(lesson));
        }
      }
      const dashboard=store.dashboard(uid),completed=dashboard.courses.find(row=>row.courseId===course.id);
      assert.deepEqual(completed.levels.map(row=>row.completedLessons),[[1,2,3],[1,2,3],[1,2,3]]);assert.equal(completed.percent,100);assert.equal(dashboard.metrics.completedCourses,1);assert.equal(dashboard.metrics.completedLessons,9);assert.equal(dashboard.certificates.length,4);assert.ok(dashboard.certificates.every(c=>c.courseId===course.id));assert.deepEqual(dashboard.certificates.map(c=>c.level).sort(),['advanced','beginner','course','intermediate']);
    }finally{store.close();}
  });
  await t.test('only Home and About Us are public and account pages never render preview data',async()=>{
    const [dashboard,appSource,backendApi,authStyles,homeStyles]=await Promise.all(['dashboard.js','index.html','api-client.js','dashboard.css','course-enhancements.css'].map(read));
    assert.match(dashboard,/path!==''&&path!=='about'&&path!=='login'/);assert.match(dashboard,/location\.hash=destination/);
    assert.doesNotMatch(dashboard,/PREVIEW DASHBOARD|SAMPLE DATA|Illustrative records|Learner 01|68%|82%/);
    assert.doesNotMatch(backendApi,/localStorage|LEprogress/);assert.match(backendApi,/progressFromRecords/);assert.match(backendApi,/state\?\.profile\?\.display_name/);
    assert.match(appSource,/class="auth-google"/);assert.match(appSource,/Continue with Google/);assert.match(authStyles,/\.auth-layout/);assert.match(dashboard,/class="btn signout-button/);assert.match(dashboard,/window\.signOut/);
    assert.doesNotMatch(appSource,/A calmer way to learn/);assert.match(appSource,/<b>Designed for every learner<\/b>/);assert.doesNotMatch(appSource,/auth-benefit-featured/);assert.match(appSource,/loginWithGoogle\(this\)/);assert.match(appSource,/r==='login'\?h:header\(\)\+h\+footer\(\)/);assert.match(authStyles,/\.auth-benefits>div:last-child\{display:flex\}/);assert.match(authStyles,/learneasy-auth-spin/);
    assert.match(appSource,/function languageControl\(\)/);assert.match(appSource,/aria-haspopup="menu"/);assert.match(appSource,/home-tech-grid/);assert.match(appSource,/courseLogo\(name\)/);assert.match(appSource,/home-learning-feature/);assert.match(homeStyles,/\.language-switcher/);assert.match(homeStyles,/\.home-learning-feature/);
    assert.match(appSource,/data-translate="Start with a skill\."/);assert.match(appSource,/data-translate="Go wherever it takes you\."/);
    assert.match(appSource,/Maharsi/);assert.match(appSource,/Vats Shah/);assert.doesNotMatch(appSource,/Vyomesh/);assert.match(appSource,/WHAT MAKES US DIFFERENT/);assert.match(appSource,/Errors explained in your language/);assert.match(appSource,/Certificates for every level/);assert.match(appSource,/footer-cta-row/);assert.match(homeStyles,/\.about-team-grid/);assert.match(homeStyles,/\.saas-footer\.footer/);
    assert.match(homeStyles,/\.coursegrid \.course \.btn\{margin-top:17px!important/);
    assert.match(appSource,/ReactDOM\.createRoot/);assert.match(appSource,/learneasy:render/);assert.match(appSource,/react@18\.3\.1/);
    assert.doesNotMatch(appSource,/hashchange',render\);render\(\)/,'the early unauthenticated renderer must not briefly display protected routes');
    function pageAt(hash,user,ready=true){
      const app={innerHTML:''},location={hash},window={LEARNEASY_AUTH:{state:{ready,user,profile:user?{role:user.role||'learner'}:null,profileLoading:!!user&&!ready}},addEventListener(){},dispatchEvent(){app.innerHTML=window.LEARNEASY_RENDERED_HTML;},localizePage(){},refreshPlatformFeatures(){}};
      const document={querySelector(){return app;},querySelectorAll(){return [];},addEventListener(){}};
      const context=createContext({window,location,document,URLSearchParams,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail}},lang:'en',w:i=>['Home','Courses','Careers & Schemes','About Us','Log in','Get started'][i]||'',languageControl:()=>'<div class="language-switcher"></div>',footer:()=>'<footer></footer>',home:()=>'<main>PUBLIC_HOME</main>',about:()=>'<main>PUBLIC_ABOUT</main>',coursesPage:()=>'<main>PRIVATE_COURSES</main>'});
      runInContext(dashboard,context);return {app,location};
    }
    for(const path of ['/courses','/course/HTML%20Foundations','/practice','/dashboard','/teacher','/careers','/certificates']){
      const wanted=decodeURIComponent(path),blocked=pageAt('#'+path,null);
      assert.equal(blocked.location.hash,'#/login?next='+encodeURIComponent(wanted),`${path} must send signed-out visitors to sign-in`);
      assert.doesNotMatch(blocked.app.innerHTML,/PRIVATE_COURSES/);
    }
    const home=pageAt('#/',null);assert.match(home.app.innerHTML,/PUBLIC_HOME/);
    const about=pageAt('#/about',null);assert.match(about.app.innerHTML,/PUBLIC_ABOUT/);
    const waiting=pageAt('#/courses',null,false);assert.match(waiting.app.innerHTML,/Checking your account/);assert.doesNotMatch(waiting.app.innerHTML,/PRIVATE_COURSES/);
    const signedIn=pageAt('#/courses',{uid:'account-a'});assert.match(signedIn.app.innerHTML,/PRIVATE_COURSES/);
    const returned=pageAt('#/login?next=%2Fcourses',{uid:'account-a'});assert.equal(returned.location.hash,'#/courses','successful sign-in should return to the requested catalogue');
  });
});
