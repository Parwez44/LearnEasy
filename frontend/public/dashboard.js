function dashSidebar(teacher=false,active='overview'){
 const items=teacher?[['⌂','Overview','/teacher'],['♙','My students','/teacher?students'],['▤','Courses','/courses'],['◷','Activity','/teacher?activity'],['◎','Account','/account']]:[['⌂','Overview','/dashboard'],['▤','My learning','/courses'],['⌘','Coding practice','/practice'],['▧','Certificates','/certificates'],['↗','Careers & schemes','/careers'],['◎','Account','/account']];
 return `<aside class="app-sidebar"><div class="side-brand">LEARNING WORKSPACE</div>${items.map((x,i)=>{const key=i===0?'overview':x[2].startsWith('/teacher?')?x[2].slice('/teacher?'.length):x[2].slice(1);return `<a class="side-link ${active===key?'active':''}" href="#${x[2]}" aria-label="${x[1]}"><span class="side-icon">${x[0]}</span><span>${x[1]}</span></a>`}).join('')}<div class="side-spacer"></div><div class="sidebar-bottom"><div class="side-brand">PREFERENCES</div><button class="side-link" onclick="document.querySelector('#access').classList.add('show')"><span class="side-icon">◎</span><span>Accessibility</span></button><a class="side-link" href="#/about"><span class="side-icon">?</span><span>Help & support</span></a></div></aside>`;
}
function workspaceHeader(teacher=false,section='Overview'){const who=window.LEARNEASY_AUTH?.state,fullName=String(who?.profile?.display_name||who?.user?.displayName||'').replace(/[._]+/g,' ').trim(),initials=fullName.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||(teacher?'ED':'LE');return `<div class="workspace-top"><div class="crumb">${teacher?'Educator workspace':'My workspace'}　/　${section}</div><div class="workspace-tools"><input class="search-box" placeholder="Search courses…" aria-label="Search courses" onkeydown="if(event.key==='Enter'){search=this.value;go('/courses')}"><button class="icon-button" aria-label="Notifications" onclick="msg('You are all caught up.')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg></button><div class="profile-chip"><span class="profile-avatar">${initials}</span><span>${escAccount(fullName)||(teacher?'Educator account':'Learner account')}</span></div></div></div>`}
function studentDashboard(){
 return `<div class="app-shell">${dashSidebar()}<main class="workspace">${workspaceHeader()}<div class="welcome-row"><div><h1 id="dashboardGreeting">Your learning, at a glance.</h1><p>Progress and activity saved to your account.</p></div><button class="btn primary" onclick="go('/courses')">Explore courses　→</button></div><div id="studentDashboardData"><div class="notice">Loading your saved study track…</div></div></main></div>`;
}
function teacherDashboard(active='overview',section='Overview'){
 return `<div class="app-shell">${dashSidebar(true,active)}<main class="workspace">${workspaceHeader(true,section)}<div class="welcome-row"><div><h1>Your learning group, at a glance.</h1><p>Progress shown here comes from learners linked to your verified institution.</p></div><button class="btn primary" onclick="go('/courses')">Manage courses　→</button></div><div id="teacherDashboardData"><div class="notice">Loading your institution’s learner records…</div></div></main></div>`;
}
function dashboardContentPage(content,active,section,teacher=window.LEARNEASY_AUTH?.state?.profile?.role==='teacher'){
 return `<div class="app-shell">${dashSidebar(teacher,active)}<main class="workspace">${workspaceHeader(teacher,section)}${content}</main></div>`;
}
function dashboardCourses(){return dashboardContentPage(coursesPage(),'courses','Courses')}
function filterDashboardLearners(q){document.querySelectorAll('#teacherLearners tr[data-learner]').forEach(row=>row.hidden=!row.dataset.learner.includes(q.toLowerCase()))}
function filterDashboardStatus(value){document.querySelectorAll('#teacherLearners tr[data-learner]').forEach(row=>row.hidden=value!=='all'&&!(value==='check'?row.dataset.status==='Check in':value==='ontrack'?row.dataset.status==='On track':row.dataset.status==='Completed'))}
function certificatePage(){return `<section class="pagehero"><div class="wrap"><h1 style="font-size:clamp(2.2rem,5vw,3.6rem);margin-top:15px">A milestone worth celebrating.</h1><p>You earn a certificate for every level you finish, and one more for completing the whole course.</p></div></section><section class="section"><div class="wrap"><div id="earned-certificates"><div class="notice">Loading your verified certificates…</div></div></div></section>`}
function achievementsPage(){return `<section class="pagehero"><div class="wrap"><h1 style="font-size:3rem;margin-top:15px">Every step counts.</h1><p>Achievements are calculated from your saved lessons and activity.</p></div></section><section class="section"><div class="wrap"><div id="learnerAchievements"><div class="notice">Loading your account activity…</div></div></div></section>`}
function accessiblePage(){return `<section class="pagehero"><div class="wrap"><h1 style="font-size:3rem;margin-top:15px">Set up your learning space.</h1><p>Accessibility options stay close so you can adjust the experience as you need.</p></div></section><section class="section"><div class="wrap"><article class="dash-panel"><h2 style="font-size:1.5rem">Accessibility tools</h2><p>Use the floating accessibility button on every page to change text size, contrast, reading font, color theme, and voice navigation.</p><button class="btn primary" onclick="document.querySelector('#access').classList.add('show')">Open accessibility controls →</button></article></div></section>`}
function accountPage(){const state=window.LEARNEASY_AUTH?.state,user=state?.user,profile=state?.profile;const name=profile?.display_name||user?.displayName||'';return `<section class="pagehero"><div class="wrap"><h1 style="font-size:3rem;margin-top:15px">Account details.</h1><p>Update the name shown on your certificates. Your sign-in email is read-only.</p></div></section><section class="section"><div class="wrap"><article class="dash-panel account-details-panel" style="max-width:680px"><h2 style="font-size:1.5rem">Personal details</h2><div class="account-email"><b>Email</b><span>${escAccount(user?.email||profile?.email||'')}</span></div><form class="account-name-form" onsubmit="return saveLearnEasyAccountName(event)"><div class="account-name-field"><label for="accountDisplayName"><b>Name on certificates</b></label><input id="accountDisplayName" class="input" name="displayName" maxlength="80" required value="${escAccount(name)}" autocomplete="name"></div><p class="muted account-name-help">If you leave your name unchanged, certificates use your Google account name.</p><div class="account-name-actions"><button class="btn primary" type="submit">Save name</button><span id="accountSaveStatus" role="status" aria-live="polite"></span></div></form></article></div></section>`}
function escAccount(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
window.saveLearnEasyAccountName=async event=>{event.preventDefault();const input=document.querySelector('#accountDisplayName'),status=document.querySelector('#accountSaveStatus'),name=input?.value.trim();if(!name)return false;try{const result=await window.LEARNEASY_AUTH.request('/api/profile',{method:'PATCH',body:JSON.stringify({displayName:name})});window.LEARNEASY_AUTH.state.profile=result.user;status.textContent='Name saved.';window.LEARNEASY_CERTIFICATE_NAME=result.user.display_name;window.localizePage?.();}catch(error){console.error('Could not save account name:',error);status.textContent='Could not save your name. Please try again.';}return false;};
function enhancedHeader(){
 const state=window.LEARNEASY_AUTH?.state,signedIn=!!state?.user,dashboardPath=state?.profile?.role==='teacher'?'/teacher':'/dashboard';
 return `<header class="top"><nav><a class="brand" href="#/"><span class="logo">L</span>LearnEasy</a><div class="links" id="primaryNav"><a href="#/">${w(0)}</a><a href="#/courses">${w(1)}</a><a href="#/careers">${w(2)}</a><a href="#/about">${w(3)}</a></div><button class="mobile-nav-toggle" type="button" aria-controls="primaryNav" aria-expanded="false" onclick="toggleMobileNav(this)" aria-label="Open navigation">☰</button><div class="tools">${languageControl()}${signedIn?`<button class="btn secondary small" onclick="go('${dashboardPath}')">My dashboard</button><button class="btn signout-button small" onclick="window.signOut?.()">Sign out</button>`:`<button class="btn secondary small" onclick="go('/login')">${w(4)}</button><button class="btn primary small" onclick="go('/courses')">${w(5)}</button>`}</div></nav></header>`;
}
function routeParts(){
 const raw=location.hash.replace(/^#\/?/,''),at=raw.indexOf('?');let path=at<0?raw:raw.slice(0,at),query=at<0?'':raw.slice(at+1);
 try{path=decodeURIComponent(path)}catch{}
 return {path,query};
}
function loginDestination(query){
 const next=new URLSearchParams(query).get('next');
 return next&&next.startsWith('/')&&!next.startsWith('//')&&!next.startsWith('/login')?next:'/dashboard';
}
function authWaitPage(){return `<section class="section"><div class="wrap"><article class="card" style="max-width:520px;margin:auto"><span class="tag">SECURE LEARNING SPACE</span><h1 style="font-size:2rem;margin-top:15px">Checking your account…</h1><p>LearnEasy will open this page after confirming your sign-in.</p></article></div></section>`}
function publishReactPage(html){
 window.LEARNEASY_RENDERED_HTML=html;
 window.dispatchEvent(new CustomEvent('learneasy:render',{detail:{html}}));
}
function syncNavMode(){
 // Remember per history entry whether a page was opened from the navbar (plain) or the dashboard, so back/forward/reload keep it.
 try{
  if(window.LEARNEASY_MODE_HASH!==location.hash){
   window.LEARNEASY_MODE_HASH=location.hash;
   if(window.LEARNEASY_CLICK_SET)window.LEARNEASY_CLICK_SET=false;
   else window.LEARNEASY_STANDALONE=history.state?.leStandalone||null;
  }
  const mode=window.LEARNEASY_STANDALONE||null;
  if((history.state?.leStandalone||null)!==mode)history.replaceState({...(history.state||{}),leStandalone:mode},'');
 }catch{}
}
function enhancedRender(){
 syncNavMode();
 const {path,query}=routeParts(),state=window.LEARNEASY_AUTH?.state;
 if(path==='login'&&state?.ready&&state.user){location.hash='#'+loginDestination(query);return;}
 if(path!==''&&path!=='about'&&path!=='login'&&path!=='privacy'&&path!=='terms'){
  if(!state||!state.ready){publishReactPage(enhancedHeader()+authWaitPage()+footer());return;}
  if(!state.user){const wanted='/'+path+(query?'?'+query:'');const destination='#/login?next='+encodeURIComponent(wanted);if(location.hash!==destination)location.hash=destination;return;}
  if(state.profileLoading||!state.profile){publishReactPage(enhancedHeader()+authWaitPage()+footer());return;}
 }
 if(path==='teacher'&&state.user&&!state.error){
  // The educator workspace is only for backend-verified teacher accounts; send everyone else to their own dashboard.
  if(!state.profile){publishReactPage(enhancedHeader()+authWaitPage()+footer());return;}
   if(state.profile.role!=='teacher'){location.hash='#/dashboard';console.error('The educator workspace is only available to verified educator accounts.');return;}
 }
 let content;
 if(path==='')content=home();else if(path==='about')content=about();else if(path==='login')content=login();else if(path==='courses')content=window.LEARNEASY_STANDALONE==='courses'?coursesPage():dashboardCourses();else if(path==='practice')content=window.LEARNEASY_STANDALONE==='practice'?practice():dashboardContentPage(practice(),'practice','Coding practice');else if(path==='dashboard')content=studentDashboard();else if(path==='teacher')content=teacherDashboard(query==='students'?'students':query==='activity'?'activity':'overview',query==='students'?'My students':query==='activity'?'Activity':'Overview');else if(path==='account')content=dashboardContentPage(accountPage(),'account','Account');else if(path==='careers')content=window.LEARNEASY_STANDALONE==='careers'?careers():dashboardContentPage(careers(),'careers','Careers & schemes');else if(path==='privacy'||path==='terms')content=legal(path);else if(path==='certificates')content=dashboardContentPage(certificatePage(),'certificates','Certificates');else if(path==='achievements')content=dashboardContentPage(achievementsPage(),'certificates','Achievements');else if(path==='accessibility')content=dashboardContentPage(accessiblePage(),'','Accessibility');else if(path.startsWith('course/'))content=dashboardContentPage(detail(path.slice(7)),'courses','Course');else content=home();
 publishReactPage(path==='login'?content:enhancedHeader()+content+footer());
}
window.toggleMobileNav=button=>{const nav=document.querySelector('#primaryNav'),open=nav?.classList.toggle('mobile-open');button.setAttribute('aria-expanded',String(!!open));button.setAttribute('aria-label',open?'Close navigation':'Open navigation');button.textContent=open?'×':'☰'};
window.dashboard=studentDashboard;window.header=enhancedHeader;window.render=enhancedRender;window.filterDashboardLearners=filterDashboardLearners;window.filterDashboardStatus=filterDashboardStatus;
window.addEventListener('hashchange',enhancedRender);window.addEventListener('le-auth-change',enhancedRender);window.addEventListener('le-profile-ready',enhancedRender);
enhancedRender();
// Navbar links open the plain page; links inside the dashboard keep opening inside the dashboard.
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href^="#/"]'),control=event.target.closest?.('button[onclick*="go("]');
 if(!link&&!control)return;
 const previous=window.LEARNEASY_STANDALONE||null;
 let next=null;
 if(link&&link.closest('header.top')){const path=link.getAttribute('href').replace(/^#\/?/,'').split('?')[0];if(['courses','practice','careers'].includes(path))next=path;}
 window.LEARNEASY_STANDALONE=next;
 window.LEARNEASY_CLICK_SET=true;setTimeout(()=>{window.LEARNEASY_CLICK_SET=false},400);
 // Clicking the link of the page that is already open (e.g. Courses inside the dashboard) does not change the hash, so re-render.
 if(next!==previous&&routeParts().path===(next||previous))setTimeout(enhancedRender,0);
},true);
