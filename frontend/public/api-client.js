(() => {
  const auth = () => window.LEARNEASY_AUTH;
  const courseIds = {'HTML Foundations':'html-foundations','CSS & Responsive Design':'css-responsive-design','JavaScript Essentials':'javascript-essentials','SQL for Everyone':'sql-for-everyone','React Essentials':'react-essentials','Node.js Backend Development':'nodejs-backend','Express.js API Development':'express-api-development','MongoDB Essentials':'mongodb-essentials','Accessible Web Design':'accessible-web-design','Digital Skills Starter':'digital-skills-starter'};
  const courseTitles = Object.fromEntries(Object.entries(courseIds).map(([title,id])=>[id,title]));
  const levels = ['beginner','intermediate','advanced'];
  const levelTitles = {beginner:'Beginner',intermediate:'Intermediate',advanced:'Advanced'};
  const lessonCounts = {'html-foundations':[6,12,16],'css-responsive-design':[8,12,16],'javascript-essentials':[11,12,16],'sql-for-everyone':[6,12,16],'react-essentials':[8,12,16],'nodejs-backend':[6,12,16],'express-api-development':[9,12,16],'mongodb-essentials':[7,12,16],'accessible-web-design':[3,3,3],'digital-skills-starter':[3,3,3]};
  const baseComplete = window.completeLevel;
  const baseCourseComplete = window.completeCourseUnit;
  let completedByLevel={};
  let pendingLessonCompletion='';
  window.lessonCompletionPending=false;
  const safe = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function setLessonCompletionPending(pending){
    window.lessonCompletionPending=pending;
    for(const button of document.querySelectorAll?.('.complete-course-unit')||[]){
      button.disabled=pending;
      button.setAttribute('aria-busy',String(pending));
      if(pending)button.textContent='Saving lesson…';
      else if(button.dataset?.idleLabel)button.textContent=button.dataset.idleLabel;
    }
  }

  function progressFromRecords(records){
    const result={};
    for(const row of records||[]){
      const title=courseTitles[row.courseId],index=levels.indexOf(row.level),total=lessonCounts[row.courseId]?.[index];
      if(!title||index<0||!total)continue;
      result[`${title}::${levelTitles[row.level]}`]=Math.round((row.completedLessons?.length||0)/total*100);
    }
    return result;
  }
  function applyProgressRecords(records){
    completedByLevel={};
    for(const row of records||[]){const title=courseTitles[row.courseId],level=levelTitles[row.level];if(title&&level)completedByLevel[`${title}::${level}`]=[...(row.completedLessons||[])];}
    window.setLearnEasyProgress?.(progressFromRecords(records));
  }
  window.completedLearnEasyLessons=(title,level)=>[...(completedByLevel[`${title}::${level}`]||[])];
  async function syncProgress(){
    const state=auth()?.state,user=state?.user;if(!user){completedByLevel={};window.resetLearnEasyProgress?.();return;}
    try{const data=await auth().request('/api/progress');if(auth()?.state?.user?.uid!==user.uid)return;applyProgressRecords(data.progress);if(location.hash.includes('/course/')||/#\/courses(\?|$)/.test(location.hash))window.render?.();}
    catch(error){if(auth()?.state?.user?.uid===user.uid)console.error('Could not load the saved study track:',error);}
  }
  window.resetLearnEasyUserData=()=>{completedByLevel={};window.resetLearnEasyProgress?.();};
  window.completeLevel=async key=>{
    const state=auth()?.state;if(!state?.user){window.msg('Sign in to save lesson progress to your account.');return;}
    const [title,levelTitle]=key.split('::'),courseId=courseIds[title],level=levels.find(x=>levelTitles[x]===levelTitle);
    if(!courseId||!level){console.error('The requested course level is not available.');return;}
    const index=levels.indexOf(level),records=await auth().request('/api/progress').catch(error=>{console.error('Could not load lesson progress:',error);return null;});if(!records)return;
    const current=records.progress.find(x=>x.courseId===courseId&&x.level===level),completed=new Set(current?.completedLessons||[]),lesson=Array.from({length:lessonCounts[courseId][index]},(_,i)=>i+1).find(n=>!completed.has(n));
    if(!lesson){window.msg('All lessons in this level are complete. Choose the next level.');return;}
    try{await auth().request(`/api/progress/${courseId}/${level}/${lesson}`,{method:'PUT',body:JSON.stringify({completed:true})});await syncProgress();window.msg(`Lesson ${lesson} saved to your account.`);window.render();}
    catch(error){console.error('Could not save lesson progress:',error);}
  };
  window.completeCourseUnit=async key=>{
    const state=auth()?.state;if(!state?.user){window.msg('Sign in to save lesson progress to your account.');return;}
    const [title,levelTitle]=key.split('::'),courseId=courseIds[title],level=levels.find(x=>levelTitles[x]===levelTitle),index=levels.indexOf(level);
    if(!courseId||index<0){console.error('The requested course level is not available.');return;}
    if(pendingLessonCompletion)return;
    const lessonIndex=typeof curriculumUnit==='number'?curriculumUnit:0,lesson=lessonIndex+1,total=lessonCounts[courseId][index];
    if(lesson>total){console.error('The requested lesson is not available in the selected level.');return;}
    const operationKey=`${courseId}:${level}:${lesson}`,startingHash=location.hash;
    pendingLessonCompletion=operationKey;setLessonCompletionPending(true);
    try{
      const records=await auth().request('/api/progress'),current=records.progress.find(x=>x.courseId===courseId&&x.level===level),completed=new Set(current?.completedLessons||[]);
      if(completed.has(lesson)){window.msg(`Lesson ${lesson} is already complete in your account.`);await syncProgress();return;}
      const result=await auth().request(`/api/progress/${courseId}/${level}/${lesson}`,{method:'PUT',body:JSON.stringify({completed:true})});
      const courseRows=await auth().request('/api/progress');applyProgressRecords(courseRows.progress);
      const levelFinished=completed.size+1===total;
      window.msg(levelFinished?`${levelTitles[level]} level complete! Your certificate is ready in Certificates.`:`Lesson ${lesson} saved to your account. Course progress: ${result.course.percent}%.`);
      if(location.hash===startingHash&&selectedLevel===index&&curriculumUnit===lessonIndex&&lesson<total)curriculumUnit=lessonIndex+1;
      // Clear the saving flag *before* re-rendering: React applies the new markup asynchronously, so clearing it
      // afterwards would leave the next lesson's button stuck on "Saving lesson…".
      pendingLessonCompletion='';setLessonCompletionPending(false);
      window.render();
    }catch(error){console.error('Could not save lesson progress:',error);}
    finally{if(pendingLessonCompletion===operationKey){pendingLessonCompletion='';setLessonCompletionPending(false);}}
  };
  window.loadLearnerDashboard=async()=>auth().request('/api/dashboard');
  window.loadTeacherDashboard=async()=>auth().request('/api/teacher/dashboard');

  function lessonChart(activity){
    const days=activity||[],max=Math.max(3,...days.map(x=>x.lessons)),points=days.map((d,i)=>`${58+i*(516/Math.max(1,days.length-1))},${151-(d.lessons/max)*105}`).join(' '),area=`58,160 ${points} 574,160`;
    return `<svg class="activity-chart" viewBox="0 0 640 190" role="img" aria-label="Lessons completed during the past seven days"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c2410c" stop-opacity=".18"/><stop offset="1" stop-color="#c2410c" stop-opacity="0"/></linearGradient></defs>${[35,75,115,155].map(y=>`<line class="chart-grid" x1="45" y1="${y}" x2="590" y2="${y}"/>`).join('')}${[0,1,2,3].map(n=>`<text class="chart-label" x="10" y="${39+n*40}">${Math.round(max*(3-n)/3)}</text>`).join('')}<polygon class="chart-area" points="${area}"/><polyline class="chart-line" points="${points}"/>${days.map((d,i)=>`<circle class="chart-point" cx="${58+i*(516/Math.max(1,days.length-1))}" cy="${151-(d.lessons/max)*105}" r="4"><title>${safe(d.day)}: ${d.lessons} lessons</title></circle><text class="chart-label" x="${58+i*(516/Math.max(1,days.length-1))}" y="179" text-anchor="middle">${safe(d.day)}</text>`).join('')}</svg><div class="chart-legend"><span><i class="legend-dot"></i>Lessons completed</span><span>Last 7 days</span></div>`;
  }
  function nextLesson(courses){
    for(const course of courses||[]){
      const title=course.title,track=typeof curriculum!=='undefined'?curriculum[title]:null;
      for(let i=0;i<(course.levels||[]).length;i++){
        const level=course.levels[i],done=new Set(level.completedLessons||[]);if(done.size>=level.totalLessons)continue;
        const number=Array.from({length:level.totalLessons},(_,n)=>n+1).find(n=>!done.has(n))||1;
        const label=track?.levels?.[i]?.units?.[number-1]?.[0]||`Lesson ${number}`;
        return {title,level:levelTitles[level.level]||level.level,number,label};
      }
    }
    return null;
  }
  function activityFeed(items){
    if(!items?.length)return '<div class="empty-activity"><p>Your completed lessons will appear here.</p></div>';
    return `<div class="feed-list">${items.map(item=>`<div class="feed-item"><span class="feed-marker">✓</span><span>Completed <b>${safe(courseTitles[item.courseId]||item.courseId)} · ${safe(levelTitles[item.level]||item.level)} lesson ${item.lessonNumber}</b><small>${new Date(item.completedAt).toLocaleString()}</small></span></div>`).join('')}</div>`;
  }
  function updateLearner(data){
    const root=document.querySelector('#studentDashboardData');if(!root)return;
    const state=auth()?.state,name=state?.profile?.display_name||state?.user?.displayName||'learner',metrics=data.metrics||{},courses=data.courses||[],certificates=data.certificates||[],activity=data.activity||[];
    const greeting=document.querySelector('#dashboardGreeting');if(greeting){const first=String(name).trim().split(/[\s._]+/)[0]||'there';greeting.textContent=`Welcome back, ${first.charAt(0).toUpperCase()+first.slice(1)}`;}
    root.innerHTML=`<section class="dashboard-kpis" aria-label="Your learning summary">${[['Overall progress',`${metrics.averageProgress||0}%`,'Across all courses','◔'],['Lessons completed',metrics.completedLessons||0,'Saved to your account','✓',1],['Certificates earned',certificates.length,'Verified course completions','▧',1],['Current streak',`${metrics.currentStreak||0} ${(metrics.currentStreak||0)===1?'day':'days'}`,'Consecutive active days','↻']].map(k=>`<article class="kpi-card${k[4]?' is-achievement':''}"><div class="kpi-top">${k[0]}<span class="kpi-icon">${k[3]}</span></div><div class="kpi-value">${k[1]}</div><div class="kpi-foot">${k[2]}</div></article>`).join('')}</section><section class="dashboard-grid"><article class="dash-panel"><div class="panel-heading"><div><h2>Learning activity</h2><p>Your completed lessons over the past seven days</p></div><span class="goal-pill">LAST 7 DAYS</span></div>${lessonChart(activity)}</article><article class="dash-panel"><div class="panel-heading"><div><h2>Course completion</h2><p>Average progress across your learning paths</p></div><span class="goal-pill">${metrics.completedCourses||0} completed</span></div><div class="completion-ring-wrap"><svg class="completion-ring" viewBox="0 0 100 100" role="img" aria-label="${metrics.averageProgress||0} percent average course completion"><circle class="ring-track" cx="50" cy="50" r="40"/><circle class="ring-progress" style="stroke-dashoffset:${251.2-(251.2*(metrics.averageProgress||0)/100)}" cx="50" cy="50" r="40"/><text class="ring-center" x="50" y="52">${metrics.averageProgress||0}%</text></svg><div class="ring-copy"><b>${metrics.completedLessons?'Your progress is saved':'Your study track starts here'}</b><p>${metrics.completedLessons?`${metrics.completedLessons} lessons completed across your courses.`:'Complete a lesson to begin building your personal progress history.'}</p></div></div><div class="mini-metrics"><div class="mini-metric"><b>${metrics.completedCourses||0} of ${metrics.totalCourses||courses.length}</b><span>Courses completed</span></div><div class="mini-metric"><b>${metrics.inProgressCourses||0}</b><span>In progress</span></div></div></article></section><section class="dash-panel course-panel"><div class="panel-heading"><div><h2>Your courses</h2><p>Course progress saved to your account</p></div><a class="btn secondary small" href="#/courses">View catalogue →</a></div><div class="course-list" id="dashboardCourseList">${courses.map(c=>`<div class="course-progress-row"><div>${window.courseLogo?.(c.title)||'▤'}</div><div><div class="course-name">${safe(c.title)}</div><div class="course-sub">${c.completedLessons} of ${c.totalLessons} lessons · ${c.complete?'Completed':c.percent?'In progress':'Not started'}</div></div><div class="progress-detail"><div class="bar"><i style="width:${c.percent}%"></i></div><span class="progress-num">${c.percent}%</span></div><button class="btn ${c.complete?'secondary':'primary'} small course-action" onclick="go('/course/${encodeURIComponent(c.title)}')">${c.percent?'Continue':'Start'}</button></div>`).join('')}</div></section><section class="bottom-grid"><article class="dash-panel"><div class="panel-heading"><div><h3>Next lesson</h3><p>Based on your saved study track</p></div><span class="tag">UP NEXT</span></div><div id="nextLessonPanel">${(()=>{const next=nextLesson(courses);return next?`<div class="next-lesson"><div class="next-icon">${window.courseLogo?.(next.title)||'▤'}</div><div style="flex:1"><b>${safe(next.label)}</b><small>${safe(next.title)} · ${safe(next.level)} · Lesson ${next.number}</small></div><button class="btn primary small" onclick="go('/course/${encodeURIComponent(next.title)}')">Resume</button></div>`:metrics.completedLessons?'<p>All available course lessons are complete. Your account certificates are ready to view.</p>':'<p>Start a course from the catalogue to see it in your learning dashboard.</p>'})()}</div></article><article class="dash-panel"><div class="panel-heading"><div><h3>Your learning streak</h3><p>Days with completed lessons</p></div></div><div class="streak-card"><div class="streak-symbol">🔥</div><div><b>${metrics.currentStreak||0} ${(metrics.currentStreak||0)===1?'day':'days'} streak</b><small>${metrics.activeDays||0} active learning days recorded</small></div></div><div class="week-dots">${activity.map(d=>`<span><i class="${d.lessons?'done':''}">${d.lessons?'✓':''}</i>${safe(d.day)}</span>`).join('')}</div></article><article class="dash-panel"><div class="panel-heading"><div><h3>Recent activity</h3><p>Your latest saved lesson completions</p></div></div>${activityFeed(data.recentActivity||[])}</article></section>`;
    window.localizePage?.();
  }
  function updateTeacher(data){
    const root=document.querySelector('#teacherDashboardData');if(!root)return;
    const metrics=data.metrics||{},students=data.students||[],activity=data.activity||[],max=Math.max(3,...activity.map(x=>x.lessons));
    root.innerHTML=`<section class="dashboard-kpis">${[['Learners',metrics.learners||0,'Linked to your institution','♙'],['Active this week',metrics.activeThisWeek||0,'With saved lesson activity','↗'],['Average progress',`${metrics.averageProgress||0}%`,'Across linked learners','◔'],['Check-ins suggested',metrics.checkInsSuggested||0,'Based on course activity','◎']].map(k=>`<article class="kpi-card${k[4]?' is-achievement':''}"><div class="kpi-top">${k[0]}<span class="kpi-icon">${k[3]}</span></div><div class="kpi-value">${k[1]}</div><div class="kpi-foot">${k[2]}</div></article>`).join('')}</section><section class="dashboard-grid"><article class="dash-panel"><div class="panel-heading"><div><h2>Group learning activity</h2><p>Lesson completions across your institution</p></div><span class="goal-pill">LAST 7 DAYS</span></div><div class="teacher-chart-bars" role="img" aria-label="Daily lesson completions for the linked institution">${activity.map(d=>`<span style="height:${Math.max(8,d.lessons/max*100)}%" data-label="${safe(d.day)}" aria-label="${safe(d.day)}: ${d.lessons} lessons"></span>`).join('')}</div></article><article class="dash-panel"><div class="panel-heading"><div><h2>Learner progress</h2><p>Only learners assigned to your verified institution</p></div><span class="goal-pill">${metrics.learners||0} learners</span></div><div class="completion-ring-wrap"><svg class="completion-ring" viewBox="0 0 100 100" role="img" aria-label="${metrics.averageProgress||0} percent average learner progress"><circle class="ring-track" cx="50" cy="50" r="40"/><circle class="ring-progress" style="stroke-dashoffset:${251.2-(251.2*(metrics.averageProgress||0)/100)}" cx="50" cy="50" r="40"/><text class="ring-center" x="50" y="52">${metrics.averageProgress||0}%</text></svg><div class="ring-copy"><b>${metrics.learners?'Your institution’s progress':'No learners linked yet'}</b><p>${metrics.learners?`${metrics.activeThisWeek||0} learners completed lessons this week.`:'Learner records appear here after they are linked to your institution.'}</p></div></div></article></section><article class="dash-panel"><div class="panel-heading"><div><h2>Learner progress</h2><p>Course details and activity from linked learner accounts</p></div><div class="toolbar" style="margin:0"><input class="input" placeholder="Search learners" aria-label="Search learners" oninput="filterDashboardLearners(this.value)"><select class="period-select" onchange="filterDashboardStatus(this.value)"><option value="all">All statuses</option><option value="check">Check in</option><option value="ontrack">On track</option><option value="completed">Completed</option></select></div></div><div class="teacher-table-wrap"><table class="teacher-table"><thead><tr><th>Learner</th><th>Course</th><th>Progress</th><th>Last active</th><th>Status</th></tr></thead><tbody id="teacherLearners">${students.map(x=>{const status=x.averageProgress===100?'Completed':x.needsSupport?'Check in':'On track',last=x.lastActive?new Date(x.lastActive).toLocaleDateString():'No activity',details=(x.courses||[]).filter(c=>c.percent>0).map(c=>`<details class="teacher-course-detail"><summary>${safe(c.title)} · ${c.percent}%</summary><div>${c.levels.map(l=>`<p>${safe(levelTitles[l.level]||l.level)}: ${l.completedCount}/${l.totalLessons} lessons <span>${l.completedLessons.length?`(lessons ${l.completedLessons.join(', ')})`:'(none yet)'}</span></p>`).join('')}</div></details>`).join('')||'<small>No lessons completed yet.</small>';return `<tr data-learner="${safe((x.displayName+' '+(x.email||'')).toLowerCase())}" data-status="${status}"><td class="learner-cell">${safe(x.displayName)}<small class="teacher-email">${safe(x.email||'')}</small></td><td><div>${x.courseCount} courses started</div>${details}</td><td><div class="progress-detail"><div class="bar"><i style="width:${x.averageProgress}%"></i></div><span class="progress-num">${x.averageProgress}%</span></div></td><td>${safe(last)}</td><td><span class="status-tag ${status==='Check in'?'checkin':''}">${status==='Check in'?'Needs support':status}</span></td></tr>`}).join('')||'<tr><td colspan="5">No learners are linked to your institution yet.</td></tr>'}</tbody></table></div></article>`;
    window.localizePage?.();
    // Sidebar shortcuts (#/teacher?students and #/teacher?activity) jump to their section and highlight the matching link.
    const view=(location.hash.split('?')[1]||'').split('&')[0];
    document.querySelectorAll('.app-sidebar a.side-link').forEach(a=>{const h=a.getAttribute('href')||'';a.classList.toggle('active',h==='#/teacher'+(view?'?'+view:''));});
    if(view==='students')document.querySelector('#teacherLearners')?.scrollIntoView({block:'start'});
    else if(view==='activity')document.querySelector('.activity-chart')?.scrollIntoView({block:'center'});
  }
  function updateAchievements(data){
    const root=document.querySelector('#learnerAchievements');if(!root)return;
    const m=data.metrics||[],checks=[['✓','First steps','Complete your first lesson',(m.completedLessons||0)>=1],['🔥','Learning rhythm','Learn on four different days',(m.activeDays||0)>=4],['▧','Path finisher','Complete a full course path',(m.completedCourses||0)>=1]];
    root.innerHTML=`<div class="cards">${checks.map(([icon,title,description,earned])=>`<article class="card"><div class="icon">${icon}</div><span class="tag">${earned?'Earned':'In progress'}</span><h3 style="margin-top:13px">${title}</h3><p>${description}</p></article>`).join('')}</div>`;window.localizePage?.();
  }
  function showDashboardError(path,error){console.error(`Could not load the ${path==='teacher'?'teacher':'student'} dashboard:`,error);}
  async function refresh(){
    const state=auth()?.state,user=state?.user;if(!user)return;
    const raw=location.hash.replace(/^#\/?/,''),path=raw.split('?')[0];if(!['dashboard','teacher','achievements'].includes(path))return;
    const uid=user.uid,hash=location.hash;
    try{
      const teacher=path==='teacher',data=teacher?await window.loadTeacherDashboard():await window.loadLearnerDashboard();
      if(auth()?.state?.user?.uid!==uid||location.hash!==hash)return;
      if(teacher)updateTeacher(data);else if(path==='achievements')updateAchievements(data);else updateLearner(data);
    }catch(error){if(auth()?.state?.user?.uid===uid&&location.hash===hash)showDashboardError(path,error);}
  }
  window.refreshLearnEasyDashboard=refresh;
  window.addEventListener('le-auth-change',()=>{if(!auth()?.state?.user){completedByLevel={};window.resetLearnEasyProgress?.();return;}syncProgress();refresh();});
  window.addEventListener('le-profile-ready',()=>{refresh();});
  window.addEventListener('hashchange',()=>{setTimeout(()=>{syncProgress();refresh();},0);});
})();
