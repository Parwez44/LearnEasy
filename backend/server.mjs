import { createServer as httpCreateServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createPublicKey, verify as verifySignature, randomBytes } from 'node:crypto';
import { DEFAULT_LEARNER_INSTITUTION_ID, TEACHER_INSTITUTIONS } from './teacher-allowlist.mjs';

const BACKEND_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = resolve(BACKEND_DIR, '..');
const FRONTEND_DIR = resolve(PROJECT_DIR, 'frontend');
const FRONTEND_DIST = resolve(FRONTEND_DIR, 'dist');
const PUBLIC_DIR = existsSync(FRONTEND_DIST) ? FRONTEND_DIST : (existsSync(FRONTEND_DIR) ? FRONTEND_DIR : PROJECT_DIR);
const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const COURSES = Object.freeze([
  { id: 'html-foundations', title: 'HTML Foundations', levels: [6, 12, 16] },
  { id: 'css-responsive-design', title: 'CSS & Responsive Design', levels: [8, 12, 16] },
  { id: 'javascript-essentials', title: 'JavaScript Essentials', levels: [11, 12, 16] },
  { id: 'sql-for-everyone', title: 'SQL for Everyone', levels: [6, 12, 16] },
  { id: 'react-essentials', title: 'React Essentials', levels: [8, 12, 16] },
  { id: 'nodejs-backend', title: 'Node.js Backend Development', levels: [6, 12, 16] },
  { id: 'express-api-development', title: 'Express.js API Development', levels: [9, 12, 16] },
  { id: 'mongodb-essentials', title: 'MongoDB Essentials', levels: [7, 12, 16] },
  { id: 'accessible-web-design', title: 'Accessible Web Design', levels: [3, 3, 3] },
  { id: 'digital-skills-starter', title: 'Digital Skills Starter', levels: [3, 3, 3] },
]);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export class Store {
  constructor(databasePath = ':memory:') {
    if (databasePath !== ':memory:') mkdirSync(dirname(resolve(databasePath)), { recursive: true });
    this.db = new DatabaseSync(databasePath);
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS users (
        uid TEXT PRIMARY KEY,
        email TEXT NOT NULL DEFAULT '',
        display_name TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT 'learner' CHECK(role IN ('learner','teacher')),
        institution_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS users_institution_role ON users(institution_id, role);
      CREATE TABLE IF NOT EXISTS progress (
        uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        course_id TEXT NOT NULL,
        level TEXT NOT NULL,
        completed_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL,
        PRIMARY KEY(uid, course_id, level)
      );
      CREATE TABLE IF NOT EXISTS activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        course_id TEXT NOT NULL,
        level TEXT NOT NULL,
        lesson_number INTEGER NOT NULL,
        completed_at TEXT NOT NULL,
        UNIQUE(uid, course_id, level, lesson_number)
      );
      CREATE INDEX IF NOT EXISTS activity_user_date ON activity(uid, completed_at);
      CREATE TABLE IF NOT EXISTS certificates (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        course_id TEXT NOT NULL,
        level TEXT NOT NULL DEFAULT 'course',
        issued_at TEXT NOT NULL,
        UNIQUE(uid, course_id, level)
      );
    `);
    this.migrateLearnerInstitutions();
    // Databases created before level certificates existed only allowed one certificate per course; migrate them.
    const certificateColumns = this.db.prepare('PRAGMA table_info(certificates)').all().map(column => column.name);
    if (!certificateColumns.includes('level')) {
      this.db.exec(`
        ALTER TABLE certificates RENAME TO certificates_old;
        CREATE TABLE certificates (
          id TEXT PRIMARY KEY,
          uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
          course_id TEXT NOT NULL,
          level TEXT NOT NULL DEFAULT 'course',
          issued_at TEXT NOT NULL,
          UNIQUE(uid, course_id, level)
        );
        INSERT INTO certificates(id,uid,course_id,level,issued_at) SELECT id,uid,course_id,'course',issued_at FROM certificates_old;
        DROP TABLE certificates_old;
      `);
    }
  }

  close() { this.db.close(); }

  migrateLearnerInstitutions() {
    return this.db.prepare("UPDATE users SET institution_id=? WHERE role='learner' AND institution_id IS NULL")
      .run(DEFAULT_LEARNER_INSTITUTION_ID).changes;
  }

  upsertUser(identity) {
    const now = new Date().toISOString();
    const role = identity.role === 'teacher' ? 'teacher' : 'learner';
    const institutionId = role === 'teacher' ? identity.institutionId : identity.institutionId || DEFAULT_LEARNER_INSTITUTION_ID;
    this.db.prepare(`INSERT INTO users(uid,email,display_name,role,institution_id,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET
      email=excluded.email, display_name=CASE WHEN users.display_name='' THEN excluded.display_name ELSE users.display_name END,
      role=excluded.role, institution_id=excluded.institution_id, updated_at=excluded.updated_at`)
      .run(identity.uid, identity.email || '', identity.name || '', role, institutionId || null, now, now);
    return this.getUser(identity.uid);
  }

  getUser(uid) { return this.db.prepare('SELECT uid,email,display_name,role,institution_id,created_at,updated_at FROM users WHERE uid=?').get(uid) || null; }

  updateDisplayName(uid, displayName) {
    this.db.prepare('UPDATE users SET display_name=?, updated_at=? WHERE uid=?').run(displayName, new Date().toISOString(), uid);
    return this.getUser(uid);
  }

  getProgress(uid) {
    return this.db.prepare('SELECT course_id,level,completed_json,updated_at FROM progress WHERE uid=?').all(uid)
      .map(row => ({ courseId: row.course_id, level: row.level, completedLessons: JSON.parse(row.completed_json), updatedAt: row.updated_at }));
  }

  getCertificates(uid) {
    // level is 'beginner' | 'intermediate' | 'advanced' (that level finished) or 'course' (every level finished).
    return this.db.prepare('SELECT id,course_id,level,issued_at FROM certificates WHERE uid=? ORDER BY issued_at DESC, rowid DESC').all(uid)
      .map(row => ({ id: row.id, courseId: row.course_id, courseTitle: COURSES.find(c => c.id === row.course_id)?.title || row.course_id, level: row.level, levelTitle: row.level === 'course' ? 'Complete course' : row.level[0].toUpperCase() + row.level.slice(1), issuedAt: row.issued_at }));
  }

  markLesson(uid, course, level, lessonNumber) {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const current = this.db.prepare('SELECT completed_json FROM progress WHERE uid=? AND course_id=? AND level=?').get(uid, course.id, level);
      const completed = new Set(current ? JSON.parse(current.completed_json) : []);
      completed.add(lessonNumber);
      this.db.prepare(`INSERT INTO progress(uid,course_id,level,completed_json,updated_at) VALUES(?,?,?,?,?)
        ON CONFLICT(uid,course_id,level) DO UPDATE SET completed_json=excluded.completed_json,updated_at=excluded.updated_at`)
        .run(uid, course.id, level, JSON.stringify([...completed].sort((a,b)=>a-b)), now);
      this.db.prepare('INSERT OR IGNORE INTO activity(uid,course_id,level,lesson_number,completed_at) VALUES(?,?,?,?,?)')
        .run(uid, course.id, level, lessonNumber, now);
      const rows = this.db.prepare('SELECT level,completed_json FROM progress WHERE uid=? AND course_id=?').all(uid, course.id);
      const progressByLevel = new Map(rows.map(row => [row.level, JSON.parse(row.completed_json)]));
      const complete = LEVELS.every((name, index) => {
        const done = progressByLevel.get(name) || [];
        return course.levels[index] === done.length;
      });
      const issue = certificateLevel => this.db.prepare('INSERT OR IGNORE INTO certificates(id,uid,course_id,level,issued_at) VALUES(?,?,?,?,?)')
        .run(`LE-${randomBytes(6).toString('hex').toUpperCase()}`, uid, course.id, certificateLevel, now);
      // One certificate for each level the learner finishes, plus one when the whole course is finished.
      const levelIndex = LEVELS.indexOf(level);
      if ((progressByLevel.get(level) || []).length === course.levels[levelIndex]) issue(level);
      if (complete) issue('course');
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return { course: this.courseProgress(uid, course), certificates: this.getCertificates(uid).filter(c => c.courseId === course.id) };
  }

  courseProgress(uid, course) {
    const rows = this.db.prepare('SELECT level,completed_json FROM progress WHERE uid=? AND course_id=?').all(uid, course.id);
    const map = new Map(rows.map(row => [row.level, JSON.parse(row.completed_json)]));
    let completedLessons = 0, totalLessons = 0;
    const levels = course.levels.map((total, index) => {
      const name = LEVELS[index], completed = map.get(name) || [];
      totalLessons += total; completedLessons += completed.length;
      return { level: name, completedLessons: completed, completedCount: completed.length, totalLessons: total, percent: Math.round(completed.length / total * 100) };
    });
    return { courseId: course.id, title: course.title, completedLessons, totalLessons, percent: Math.round(completedLessons / totalLessons * 100), complete: completedLessons === totalLessons, levels };
  }

  dashboard(uid) {
    const allCourses = COURSES.map(course => this.courseProgress(uid, course));
    const courses = allCourses.filter(course => course.completedLessons > 0);
    const totalLessons = allCourses.reduce((n,c)=>n+c.totalLessons,0);
    const completedLessons = allCourses.reduce((n,c)=>n+c.completedLessons,0);
    const completedCourses = allCourses.filter(c=>c.complete).length;
    const days = Array.from({length:7},(_,i)=>{const d=new Date();d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(6-i));return d;});
    const activity = days.map(day=>{
      const next=new Date(day);next.setDate(next.getDate()+1);
      const row=this.db.prepare('SELECT COUNT(*) AS count FROM activity WHERE uid=? AND completed_at>=? AND completed_at<?').get(uid,day.toISOString(),next.toISOString());
      return { day: day.toLocaleDateString('en',{weekday:'short',timeZone:'UTC'}), lessons: row.count };
    });
    const activeDates = this.db.prepare('SELECT DISTINCT substr(completed_at,1,10) AS day FROM activity WHERE uid=? ORDER BY day DESC').all(uid).map(r=>r.day);
    const recentActivity = this.db.prepare('SELECT course_id,level,lesson_number,completed_at FROM activity WHERE uid=? ORDER BY completed_at DESC,id DESC LIMIT 5').all(uid)
      .map(row=>({courseId:row.course_id,level:row.level,lessonNumber:row.lesson_number,completedAt:row.completed_at}));
    let streak=0, cursor=new Date();cursor.setUTCHours(0,0,0,0);
    // A streak counts consecutive UTC calendar days ending today or yesterday.
    if(activeDates[0]){const today=cursor.toISOString().slice(0,10);if(activeDates[0]!==today)cursor.setUTCDate(cursor.getUTCDate()-1);for(const day of activeDates){if(day!==cursor.toISOString().slice(0,10))break;streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}}
    return { courses, metrics:{ averageProgress: totalLessons?Math.round(completedLessons/totalLessons*100):0, completedLessons, completedCourses, inProgressCourses:courses.filter(c=>!c.complete).length, totalCourses:COURSES.length, currentStreak:streak, activeDays:activeDates.length }, activity, recentActivity, certificates:this.getCertificates(uid) };
  }

  teacherStudents(institutionId) {
    const users=this.db.prepare("SELECT uid,email,display_name FROM users WHERE role='learner' AND institution_id=? ORDER BY display_name").all(institutionId);
    return users.map(user=>{
      const courses=COURSES.map(course=>this.courseProgress(user.uid,course));
      const startedCourses=courses.filter(course=>course.completedLessons>0);
      const total=startedCourses.reduce((n,c)=>n+c.totalLessons,0), done=startedCourses.reduce((n,c)=>n+c.completedLessons,0);
      const last=this.db.prepare('SELECT MAX(completed_at) AS last_active FROM activity WHERE uid=?').get(user.uid)?.last_active || null;
      const averageProgress=total?Math.round(done/total*100):0;
      const lastActiveDate=last?Date.parse(last):0;
      const needsSupport=!last||Date.now()-lastActiveDate>7*24*60*60*1000||averageProgress<25;
      return { uid:user.uid, email:user.email, displayName:user.display_name || 'Learner', courseCount:startedCourses.length, averageProgress, completedCourses:startedCourses.filter(c=>c.complete).length, lastActive:last, needsSupport, courses };
    });
  }

  teacherDashboard(institutionId) {
    const students=this.teacherStudents(institutionId);
    const sevenDaysAgo=new Date(Date.now()-7*24*60*60*1000).toISOString();
    const active=new Set(this.db.prepare(`SELECT DISTINCT a.uid FROM activity a JOIN users u ON u.uid=a.uid
      WHERE u.role='learner' AND u.institution_id=? AND a.completed_at>=?`).all(institutionId,sevenDaysAgo).map(r=>r.uid));
    const average=students.length?Math.round(students.reduce((n,s)=>n+s.averageProgress,0)/students.length):0;
    const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(6-i));return d;});
    const activity=days.map(day=>{const next=new Date(day);next.setUTCDate(next.getUTCDate()+1);const row=this.db.prepare(`SELECT COUNT(*) AS count FROM activity a JOIN users u ON u.uid=a.uid
      WHERE u.role='learner' AND u.institution_id=? AND a.completed_at>=? AND a.completed_at<?`).get(institutionId,day.toISOString(),next.toISOString());return {day:day.toLocaleDateString('en',{weekday:'short',timeZone:'UTC'}),lessons:row.count};});
    return {students,activity,metrics:{learners:students.length,activeThisWeek:active.size,averageProgress:average,checkInsSuggested:students.filter(s=>s.needsSupport).length}};
  }
}

let certCache = { values: null, expiresAt: 0 };
async function firebaseCertificateKeys() {
  if (certCache.values && certCache.expiresAt > Date.now()) return certCache.values;
  const url='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
  const response=await fetch(url,{signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new HttpError(503,'Authentication verification is temporarily unavailable.');
  const values=await response.json();
  const age=Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||300);
  certCache={values,expiresAt:Date.now()+Math.max(60,age)*1000};
  return values;
}

export function identityFromFirebasePayload(payload) {
  const email=typeof payload.email==='string'?payload.email.trim().toLowerCase():'';
  const approvedInstitution=payload.email_verified===true?TEACHER_INSTITUTIONS.get(email):null;
  return {
    uid:payload.sub,
    email:typeof payload.email==='string'?payload.email:'',
    name:typeof payload.name==='string'?payload.name:'',
    role:approvedInstitution?'teacher':'learner',
    institutionId:approvedInstitution||(typeof payload.institutionId==='string'?payload.institutionId:null),
    claims:payload,
  };
}

export async function verifyFirebaseToken(token, projectId = process.env.FIREBASE_PROJECT_ID) {
  if(!projectId)throw new HttpError(503,'Firebase project is not configured on the backend.');
  const parts=String(token).split('.');
  if(parts.length!==3)throw new HttpError(401,'Sign-in token is invalid.');
  let header,payload,signature;
  try{header=JSON.parse(Buffer.from(parts[0],'base64url').toString());payload=JSON.parse(Buffer.from(parts[1],'base64url').toString());signature=Buffer.from(parts[2],'base64url');}
  catch{throw new HttpError(401,'Sign-in token is invalid.');}
  const now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||payload.aud!==projectId||payload.iss!==`https://securetoken.google.com/${projectId}`||typeof payload.sub!=='string'||!payload.sub||payload.sub.length>128||!Number.isFinite(payload.exp)||payload.exp<=now||!Number.isFinite(payload.iat)||payload.iat>now+300||!Number.isFinite(payload.auth_time)||payload.auth_time>now)
    throw new HttpError(401,'Sign-in token is invalid or expired.');
  const certs=await firebaseCertificateKeys(),cert=certs[header.kid];
  if(!cert) { certCache={values:null,expiresAt:0};throw new HttpError(401,'Sign-in token signing key is not recognized.'); }
  const valid=verifySignature('RSA-SHA256',Buffer.from(`${parts[0]}.${parts[1]}`),createPublicKey(cert),signature);
  if(!valid)throw new HttpError(401,'Sign-in token signature is invalid.');
  return identityFromFirebasePayload(payload);
}

function json(res,status,value){const data=Buffer.from(JSON.stringify(value));res.writeHead(status,{'content-type':'application/json; charset=utf-8','content-length':data.length,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});res.end(data);}
async function readJson(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw new HttpError(413,'Request body is too large.');}if(!raw)return {};try{return JSON.parse(raw);}catch{throw new HttpError(400,'Request body must be valid JSON.');}}
function requireCourse(id){const course=COURSES.find(c=>c.id===id);if(!course)throw new HttpError(404,'Course was not found.');return course;}
function requireLevel(course,level,lesson){const index=LEVELS.indexOf(level);if(index<0)throw new HttpError(400,'Course level is not valid.');const number=Number(lesson);if(!Number.isInteger(number)||number<1||number>course.levels[index])throw new HttpError(400,'Lesson number is outside this course level.');return number;}
function coursePayload(){return COURSES.map(c=>({id:c.id,title:c.title,levels:LEVELS.map((name,i)=>({name,totalLessons:c.levels[i]}))}));}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};

export function createHandler({store=new Store(process.env.DATABASE_PATH||resolve(BACKEND_DIR,'data','learneasy.sqlite')),authVerifier=verifyFirebaseToken,allowedOrigins=(process.env.ALLOWED_ORIGINS||'http://localhost:4173,http://127.0.0.1:4173').split(',').map(x=>x.trim()),serveStatic=true}={}){
  return async(req,res)=>{
    const origin=req.headers.origin;
    if(origin&&allowedOrigins.includes(origin)){res.setHeader('access-control-allow-origin',origin);res.setHeader('vary','Origin');res.setHeader('access-control-allow-headers','authorization,content-type');res.setHeader('access-control-allow-methods','GET,PUT,PATCH,OPTIONS');}
    if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
    try{
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'&&url.pathname==='/health')return json(res,200,{ok:true,service:'LearnEasy API'});
      if(req.method==='GET'&&url.pathname==='/api/courses')return json(res,200,{courses:coursePayload()});
      if(url.pathname.startsWith('/api/')){
        const match=String(req.headers.authorization||'').match(/^Bearer\s+(.+)$/i);
        if(!match)throw new HttpError(401,'Sign in to access this resource.');
        let identity;
        try { identity=await authVerifier(match[1]); }
        catch(error) { if(error instanceof HttpError)throw error; throw new HttpError(503,'Authentication verification is temporarily unavailable.'); }
        if(!identity?.uid)throw new HttpError(401,'Sign-in token is invalid or expired.');
        if(req.method==='GET'&&url.pathname==='/api/me')return json(res,200,{user:store.upsertUser(identity)});
        const user=store.upsertUser(identity);
        if(req.method==='PATCH'&&url.pathname==='/api/profile'){
          const body=await readJson(req);if(typeof body.displayName!=='string'||body.displayName.trim().length<1||body.displayName.trim().length>80)throw new HttpError(400,'Display name must be 1 to 80 characters.');
          return json(res,200,{user:store.updateDisplayName(user.uid,body.displayName.trim())});
        }
        if(req.method==='GET'&&url.pathname==='/api/dashboard')return json(res,200,store.dashboard(user.uid));
        if(req.method==='GET'&&url.pathname==='/api/progress')return json(res,200,{progress:store.getProgress(user.uid)});
        const progressMatch=url.pathname.match(/^\/api\/progress\/([^/]+)\/([^/]+)\/(\d+)$/);
        if(req.method==='PUT'&&progressMatch){
          const body=await readJson(req);if(body.completed!==true)throw new HttpError(400,'A lesson can only be recorded as complete.');
          const course=requireCourse(progressMatch[1]),level=progressMatch[2],lesson=requireLevel(course,level,progressMatch[3]);
          return json(res,200,store.markLesson(user.uid,course,level,lesson));
        }
        if(req.method==='GET'&&url.pathname==='/api/certificates')return json(res,200,{certificates:store.getCertificates(user.uid)});
        if(req.method==='GET'&&url.pathname.startsWith('/api/certificates/')){
          const id=decodeURIComponent(url.pathname.slice('/api/certificates/'.length));
          const certificate=store.getCertificates(user.uid).find(c=>c.id===id);if(!certificate)throw new HttpError(404,'Certificate was not found.');
          return json(res,200,{certificate});
        }
        if(req.method==='GET'&&url.pathname==='/api/teacher/students'){
          if(user.role!=='teacher'||!user.institution_id)throw new HttpError(403,'A verified teacher account and institution are required.');
          return json(res,200,{students:store.teacherStudents(user.institution_id)});
        }
        if(req.method==='GET'&&url.pathname==='/api/teacher/dashboard'){
          if(user.role!=='teacher'||!user.institution_id)throw new HttpError(403,'A verified teacher account and institution are required.');
          return json(res,200,store.teacherDashboard(user.institution_id));
        }
        throw new HttpError(404,'API route was not found.');
      }
      if(!serveStatic||!['GET','HEAD'].includes(req.method))throw new HttpError(404,'Page was not found.');
      let requested=decodeURIComponent(url.pathname);
      if(requested==='/')requested='/index.html';
      if(requested.split('/').some(part=>part==='..'||part==='backend'||part.startsWith('.')))throw new HttpError(404,'Page was not found.');
      const target=resolve(PUBLIC_DIR,`.${requested}`);
      if(!target.startsWith(PUBLIC_DIR+sep)&&target!==PUBLIC_DIR)throw new HttpError(404,'Page was not found.');
      const info=await stat(target).catch(()=>null);if(!info?.isFile())throw new HttpError(404,'Page was not found.');
      res.writeHead(200,{'content-type':mime[extname(target)]||'application/octet-stream','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','cache-control':'no-cache'});
      if(req.method==='HEAD')return res.end();createReadStream(target).pipe(res);return;
    }catch(error){
      if(error instanceof HttpError)return json(res,error.status,{error:error.message});
      if(error?.name==='SqliteError'){console.error('Database request failed:',error.message);return json(res,500,{error:'The request could not be saved. Please try again.'});}
      console.error('Unhandled API error:',error?.message||error);return json(res,500,{error:'Something went wrong. Please try again.'});
    }
  };
}


export function createApp(options={}) {
  return httpCreateServer(createHandler(options));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = createApp();
  const port = Number(process.env.PORT || 4173);

  app.listen(port, '0.0.0.0', () => {
    console.log(`LearnEasy server ready on port ${port}`);
  });
}
