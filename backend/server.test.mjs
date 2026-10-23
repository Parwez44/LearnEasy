import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Readable, Writable } from 'node:stream';
import { COURSES, createHandler, identityFromFirebasePayload, Store } from './server.mjs';

test('only the verified allowlisted email receives the teacher role', t => {
  const teacher = identityFromFirebasePayload({
    sub: 'teacher-pilot',
    email: ' Parwez4400@Gmail.com ',
    email_verified: true,
    institutionId: 'untrusted-client-value',
  });
  assert.equal(teacher.role, 'teacher');
  assert.equal(teacher.institutionId, 'learneasy-pilot');

  const unverified = identityFromFirebasePayload({
    sub: 'unverified-pilot',
    email: 'parwez4400@gmail.com',
    email_verified: false,
  });
  assert.equal(unverified.role, 'learner');

  const anotherEmail = identityFromFirebasePayload({
    sub: 'another-user',
    email: 'someone-else@example.com',
    email_verified: true,
    institutionId: 'learneasy-pilot',
  });
  assert.equal(anotherEmail.role, 'learner');

  const store = new Store(':memory:');
  t.after(() => store.close());
  const profile = store.upsertUser(teacher);
  assert.equal(profile.role, 'teacher');
  assert.equal(profile.institution_id, 'learneasy-pilot');
});

test('existing unassigned learners are linked to the pilot institution at startup', t => {
  const store=new Store(':memory:');t.after(()=>store.close());
  store.upsertUser({uid:'existing-learner',email:'existing@example.test',name:'Existing learner',role:'learner'});
  store.db.prepare('UPDATE users SET institution_id=NULL WHERE uid=?').run('existing-learner');
  assert.equal(store.migrateLearnerInstitutions(),1);
  assert.equal(store.getUser('existing-learner').institution_id,'learneasy-pilot');
});

test('teacher status reflects each learner’s started courses', t => {
  const store=new Store(':memory:');t.after(()=>store.close());
  for(const uid of ['idle-learner','active-learner','finished-learner'])store.upsertUser({uid,email:`${uid}@example.test`,name:uid,role:'learner',institutionId:'school-a'});
  const course=COURSES.find(item=>item.id==='html-foundations');
  for(let lesson=1;lesson<=6;lesson++)store.markLesson('active-learner',course,'beginner',lesson);
  for(let lesson=1;lesson<=3;lesson++)store.markLesson('active-learner',course,'intermediate',lesson);
  for(const [levelIndex,level] of ['beginner','intermediate','advanced'].entries()){
    for(let lesson=1;lesson<=course.levels[levelIndex];lesson++)store.markLesson('finished-learner',course,level,lesson);
  }
  const students=new Map(store.teacherStudents('school-a').map(student=>[student.uid,student]));
  assert.equal(students.get('idle-learner').courseCount,0);
  assert.equal(students.get('idle-learner').needsSupport,true);
  assert.equal(students.get('active-learner').courseCount,1);
  assert.equal(students.get('active-learner').averageProgress,26);
  assert.equal(students.get('active-learner').needsSupport,false);
  assert.equal(students.get('finished-learner').courseCount,1);
  assert.equal(students.get('finished-learner').averageProgress,100);
  assert.equal(students.get('finished-learner').completedCourses,1);
  assert.equal(students.get('finished-learner').needsSupport,false);
});

test('API protects learner data, enforces institution access, tracks lessons, and issues completion certificates', async t => {
  const store=new Store(':memory:');
  const identities={
    'learner-a':{uid:'learner-a',email:'a@example.test',name:'Learner A',role:'learner',institutionId:'campus-a'},
    'learner-b':{uid:'learner-b',email:'b@example.test',name:'Learner B',role:'learner',institutionId:'campus-b'},
    'learner-c':{uid:'learner-c',email:'c@example.test',name:'Learner C',role:'learner',institutionId:null},
    'learner-pilot':{uid:'learner-pilot',email:'pilot-learner@example.test',name:'Pilot Learner',role:'learner',institutionId:null},
    'teacher-a':{uid:'teacher-a',email:'t@example.test',name:'Teacher A',role:'teacher',institutionId:'campus-a'},
    'teacher-pilot':{uid:'teacher-pilot',email:'parwez4400@gmail.com',name:'Pilot Teacher',role:'teacher',institutionId:'learneasy-pilot'},
    'teacher-unassigned':{uid:'teacher-unassigned',name:'Teacher without institution',role:'teacher',institutionId:null},
  };
  const handler=createHandler({store,authVerifier:async token=>identities[token]||null,serveStatic:true});
  t.after(()=>store.close());
  const api=async(path,token,options={})=>{
    const chunks=[];let status=200;const headers={};
    const req=Readable.from(options.body?[Buffer.from(options.body)]:[]);req.method=options.method||'GET';req.url=path;req.headers={...(options.body?{'content-type':'application/json'}:{}),...(token?{authorization:`Bearer ${token}`} : {}),...(options.headers||{})};
    const res=new Writable({write(chunk,_encoding,callback){chunks.push(Buffer.from(chunk));callback();}});res.setHeader=(name,value)=>{headers[name.toLowerCase()]=value;};res.writeHead=(code,values={})=>{status=code;for(const [name,value] of Object.entries(values))headers[name.toLowerCase()]=value;};
    const finished=once(res,'finish');await handler(req,res);await finished;
    return {status,headers:{...headers,get:name=>headers[name.toLowerCase()]||null},get: name=>headers[name.toLowerCase()]||null,json:async()=>JSON.parse(Buffer.concat(chunks).toString()),text:async()=>Buffer.concat(chunks).toString()};
  };

  await t.test('health and course catalogue are public',async()=>{
    const health=await api('/health');assert.equal(health.status,200);assert.equal((await health.json()).ok,true);
    const response=await api('/api/courses');const body=await response.json();assert.equal(response.status,200);assert.equal(body.courses.length,10);
    assert.deepEqual(body.courses[0].levels.map(x=>x.totalLessons),[6,12,16]);
    const expectedLessons={'css-responsive-design':[8,12,16],'javascript-essentials':[11,12,16],'react-essentials':[8,12,16],'nodejs-backend':[6,12,16],'express-api-development':[9,12,16],'mongodb-essentials':[7,12,16]};
    for(const [id,expected] of Object.entries(expectedLessons))assert.deepEqual(body.courses.find(course=>course.id===id).levels.map(x=>x.totalLessons),expected);
  });

  await t.test('private routes require a bearer token',async()=>{
    const response=await api('/api/dashboard');assert.equal(response.status,401);assert.match((await response.json()).error,/Sign in/);
    const invalid=await api('/api/dashboard','not-a-real-token');assert.equal(invalid.status,401);
  });

  await t.test('CORS preflight allows the lesson write method for approved origins',async()=>{
    const response=await api('/api/progress/html-foundations/beginner/1',null,{method:'OPTIONS',headers:{origin:'http://localhost:4173'}});
    assert.equal(response.status,204);assert.equal(response.get('access-control-allow-origin'),'http://localhost:4173');assert.match(response.get('access-control-allow-methods'),/PUT/);
    const denied=await api('/api/progress/html-foundations/beginner/1',null,{method:'OPTIONS',headers:{origin:'https://unapproved.example'}});assert.equal(denied.get('access-control-allow-origin'),null);
  });

  await t.test('learner profile and own progress are isolated',async()=>{
    const profile=await api('/api/me','learner-a');assert.equal(profile.status,200);assert.equal((await profile.json()).user.role,'learner');
    const updated=await api('/api/profile','learner-a',{method:'PATCH',body:JSON.stringify({displayName:'A Learner',role:'teacher',institutionId:'campus-b'})});
    const user=(await updated.json()).user;assert.equal(updated.status,200);assert.equal(user.display_name,'A Learner');assert.equal(user.role,'learner');assert.equal(user.institution_id,'campus-a');
    const reloaded=await api('/api/me','learner-a');assert.equal((await reloaded.json()).user.display_name,'A Learner','a saved certificate name should persist after profile reload');
    const invalidProfile=await api('/api/profile','learner-a',{method:'PATCH',body:JSON.stringify({displayName:' '})});assert.equal(invalidProfile.status,400);
    const mark=await api('/api/progress/html-foundations/beginner/1','learner-a',{method:'PUT',body:JSON.stringify({completed:true})});
    assert.equal(mark.status,200);const progress=(await mark.json()).course;assert.equal(progress.levels[0].completedCount,1);assert.equal(progress.percent,3);
    await api('/api/progress/css-responsive-design/beginner/1','learner-b',{method:'PUT',body:JSON.stringify({completed:true})});
    await api('/api/progress/css-responsive-design/beginner/2','learner-b',{method:'PUT',body:JSON.stringify({completed:true})});
    const invalidLevel=await api('/api/progress/html-foundations/novice/1','learner-a',{method:'PUT',body:JSON.stringify({completed:true})});assert.equal(invalidLevel.status,400);
    const invalidLesson=await api('/api/progress/html-foundations/beginner/7','learner-a',{method:'PUT',body:JSON.stringify({completed:true})});assert.equal(invalidLesson.status,400);
    const noCompletion=await api('/api/progress/html-foundations/beginner/2','learner-a',{method:'PUT',body:JSON.stringify({completed:false})});assert.equal(noCompletion.status,400);
    const ownA=(await (await api('/api/progress','learner-a')).json()).progress,ownB=(await (await api('/api/progress','learner-b')).json()).progress;
    assert.deepEqual(ownA.map(row=>row.courseId),['html-foundations']);assert.deepEqual(ownB.map(row=>row.courseId),['css-responsive-design']);
    const dashboardA=await (await api('/api/dashboard','learner-a')).json(),dashboardB=await (await api('/api/dashboard','learner-b')).json();
    assert.equal(dashboardA.metrics.completedLessons,1);assert.equal(dashboardB.metrics.completedLessons,2);
    assert.deepEqual(dashboardA.recentActivity.map(row=>row.courseId),['html-foundations']);assert.deepEqual(dashboardB.recentActivity.map(row=>row.courseId),['css-responsive-design','css-responsive-design']);
    assert.deepEqual(dashboardA.courses.map(course=>course.courseId),['html-foundations']);assert.deepEqual(dashboardB.courses.map(course=>course.courseId),['css-responsive-design']);assert.equal(dashboardA.metrics.totalCourses,10);assert.equal(dashboardB.metrics.totalCourses,10);
  });

  await t.test('new React and MongoDB progress is stored separately per learner',async()=>{
    const react=await api('/api/progress/react-essentials/beginner/1','learner-a',{method:'PUT',body:JSON.stringify({completed:true})});
    const mongo=await api('/api/progress/mongodb-essentials/advanced/16','learner-b',{method:'PUT',body:JSON.stringify({completed:true})});
    assert.equal(react.status,200);assert.equal(mongo.status,200);
    const progressA=(await (await api('/api/progress','learner-a')).json()).progress;
    const progressB=(await (await api('/api/progress','learner-b')).json()).progress;
    assert.ok(progressA.some(row=>row.courseId==='react-essentials'&&row.level==='beginner'&&row.completedLessons.includes(1)));
    assert.ok(progressB.some(row=>row.courseId==='mongodb-essentials'&&row.level==='advanced'&&row.completedLessons.includes(16)));
    assert.ok(!progressA.some(row=>row.courseId==='mongodb-essentials'));
    assert.ok(!progressB.some(row=>row.courseId==='react-essentials'));
  });

  await t.test('teacher view is role and institution scoped',async()=>{
    await api('/api/me','learner-b');await api('/api/me','teacher-a');
    const forbidden=await api('/api/teacher/students','learner-a');assert.equal(forbidden.status,403);
    const listed=await api('/api/teacher/students','teacher-a');const body=await listed.json();assert.equal(listed.status,200);assert.deepEqual(body.students.map(x=>x.uid),['learner-a']);
    const teacherDashboard=await api('/api/teacher/dashboard','teacher-a');const summary=await teacherDashboard.json();assert.equal(teacherDashboard.status,200);assert.equal(summary.metrics.learners,1);assert.equal(summary.students[0].uid,'learner-a');assert.equal(summary.students[0].needsSupport,true);assert.equal(summary.students[0].courses.length,10);assert.equal(summary.students[0].courses.find(c=>c.courseId==='html-foundations').levels[0].completedLessons.includes(1),true);
    const noInstitution=await api('/api/teacher/students','teacher-unassigned');assert.equal(noInstitution.status,403);
    await api('/api/me','learner-pilot');await api('/api/me','teacher-pilot');
    const pilotDashboard=await api('/api/teacher/dashboard','teacher-pilot');const pilotSummary=await pilotDashboard.json();
    assert.equal(pilotDashboard.status,200);assert.equal(pilotSummary.metrics.learners,1);assert.deepEqual(pilotSummary.students.map(student=>student.uid),['learner-pilot']);
  });

  await t.test('certificate is issued only after all lessons in all levels are completed',async()=>{
    for(const [level,count] of [['beginner',6],['intermediate',12],['advanced',16]]){
      for(let lesson=1;lesson<=count;lesson++){
        const response=await api(`/api/progress/html-foundations/${level}/${lesson}`,'learner-a',{method:'PUT',body:JSON.stringify({completed:true})});
        assert.equal(response.status,200);
      }
    }
    const response=await api('/api/certificates','learner-a');const certificates=(await response.json()).certificates;
    assert.deepEqual(certificates.map(c=>c.level).sort(),['advanced','beginner','course','intermediate']);
    assert.ok(certificates.every(c=>c.courseId==='html-foundations'&&/^LE-[A-F0-9]{12}$/.test(c.id)));
    assert.equal(certificates.find(c=>c.level==='beginner').levelTitle,'Beginner');
    const dashboard=await api('/api/dashboard','learner-a');const data=await dashboard.json();const course=data.courses.find(c=>c.courseId==='html-foundations');
    assert.equal(course.percent,100);assert.equal(course.completedLessons,34);assert.equal(data.metrics.completedCourses,1);
    const privateCert=await api(`/api/certificates/${certificates[0].id}`,'learner-b');assert.equal(privateCert.status,404);
  });

  await t.test('a level certificate is issued as soon as that level is finished, not before',async()=>{
    for(let lesson=1;lesson<=2;lesson++)await api(`/api/progress/accessible-web-design/beginner/${lesson}`,'learner-c',{method:'PUT',body:JSON.stringify({completed:true})});
    let list=(await (await api('/api/certificates','learner-c')).json()).certificates;
    assert.equal(list.length,0);
    await api('/api/progress/accessible-web-design/beginner/3','learner-c',{method:'PUT',body:JSON.stringify({completed:true})});
    list=(await (await api('/api/certificates','learner-c')).json()).certificates;
    assert.deepEqual(list.map(c=>[c.courseId,c.level]),[['accessible-web-design','beginner']]);
    await api('/api/progress/accessible-web-design/beginner/3','learner-c',{method:'PUT',body:JSON.stringify({completed:true})});
    list=(await (await api('/api/certificates','learner-c')).json()).certificates;
    assert.equal(list.length,1,'repeating a lesson must not duplicate the certificate');
  });

  await t.test('static app is served without exposing backend files',async()=>{
    const page=await api('/');assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
    const hidden=await api('/backend/server.mjs');assert.equal(hidden.status,404);
  });

  await t.test('built React UI, styles, and account API work together through the backend',async()=>{
    const [page,reactApp,baseStyles,profile,dashboard]=await Promise.all([
      api('/'),api('/react-app.js'),api('/styles/base.css'),api('/api/me','learner-b'),api('/api/dashboard','learner-b')
    ]);
    const html=await page.text();assert.equal(page.status,200);assert.match(html,/id="app"/);assert.match(html,/react-app\.js/);
    assert.equal(reactApp.status,200);assert.match(reactApp.headers.get('content-type'),/javascript/);assert.match(await reactApp.text(),/ReactDOM\.createRoot/);
    assert.equal(baseStyles.status,200);assert.match(baseStyles.headers.get('content-type'),/text\/css/);assert.ok((await baseStyles.text()).length>5000);
    const assets=[...html.matchAll(/(?:src|href)="([^\"]+)"/g)].map(match=>match[1]).filter(asset=>!/^https?:/i.test(asset));
    for(const asset of assets){const response=await api(asset.startsWith('/')?asset:`/${asset}`);assert.equal(response.status,200,`The built page references a missing asset: ${asset}`);}
    assert.equal(profile.status,200);assert.equal((await profile.json()).user.uid,'learner-b');
    assert.equal(dashboard.status,200);assert.ok((await dashboard.json()).metrics);
  });
});
