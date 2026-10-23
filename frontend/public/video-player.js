// In-page lesson video player.
//
// Why this exists: a plain <iframe src="youtube.com/embed/ID"> shows a black
// "Video unavailable" box whenever the uploader has switched embedding off (or
// removed the video), and there is no way for the page to notice. This player
// uses the YouTube IFrame Player API so the page *is told* when a video cannot
// play, and then automatically tries the next candidate for that course. If no
// candidate can be played inside the site, a clear fallback card is shown with
// links that open YouTube.
//
// To change or add videos, edit LESSON_VIDEOS below. Put the video you most want
// first; later entries are only used when the earlier ones cannot be embedded.
(() => {
  const LESSON_VIDEOS = {
    'HTML Foundations': ['E3ByCRqE7Lo', 'kUMe1FH4CHE', 'mU6anWqZJcc'],
    'CSS & Responsive Design': ['u5-K_ua9sOw', 'OXGznpKZ_sA', 'mU6anWqZJcc'],
    'JavaScript Essentials': ['hKB-YGF14SY', 'PkZNo7MFNFg'],
    'SQL for Everyone': ['blkZ6APzT8Q', 'HXV3zeQKqGY', '5OdVJbNCSso'],
    'React Essentials': ['RGKi6LSPDLU', 'bMknfKXIFA8'],
    'Node.js Backend Development': ['BLl32FvcdVM', 'Oe421EPjeBE'],
    'Express.js API Development': ['46Mjvdv_UUM', 'Oe421EPjeBE'],
    'MongoDB Essentials': ['rU9ZODw5yvU'],
    'Accessible Web Design': ['OXGznpKZ_sA', 'mU6anWqZJcc'],
    'Digital Skills Starter': ['kUMe1FH4CHE', 'mU6anWqZJcc']
  };
  const SEARCH_TERMS = {
    'HTML Foundations': 'HTML tutorial for beginners',
    'CSS & Responsive Design': 'CSS responsive design tutorial for beginners',
    'JavaScript Essentials': 'JavaScript tutorial for beginners',
    'SQL for Everyone': 'SQL tutorial for beginners',
    'React Essentials': 'React tutorial for beginners',
    'Node.js Backend Development': 'Node.js tutorial for beginners',
    'Express.js API Development': 'Express.js API tutorial',
    'MongoDB Essentials': 'MongoDB tutorial for beginners',
    'Accessible Web Design': 'web accessibility tutorial for beginners',
    'Digital Skills Starter': 'basic computer and internet skills for beginners'
  };
  window.LEARNEASY_LESSON_VIDEOS = LESSON_VIDEOS;

  const READY_TIMEOUT_MS = 15000;
  const resumeAt = new Map();           // videoId -> seconds, survives page re-renders
  let apiPromise = null;
  let counter = 0;

  const watchUrl = id => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  const searchUrl = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  const uiLang = () => (['en', 'hi', 'mr'].includes(window.lang) ? window.lang : 'en');

  function loadApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      const timer = setTimeout(() => reject(new Error('YouTube API timed out')), 12000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof previous === 'function') previous();
        resolve(window.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => { clearTimeout(timer); reject(new Error('YouTube API blocked')); };
      document.head.appendChild(script);
    }).catch(error => { apiPromise = null; throw error; });
    return apiPromise;
  }

  function showFallback(shell, message) {
    const frame = shell.querySelector('.video-frame');
    const fallback = shell.querySelector('.video-fallback');
    if (frame) frame.hidden = true;
    if (fallback) {
      const note = fallback.querySelector('.video-fallback-message');
      if (note && message) note.textContent = message;
      fallback.hidden = false;
    }
    shell.dataset.state = 'fallback';
  }

  function setTitle(shell, title, author) {
    const card = shell.closest('.video-card') || shell.parentElement;
    const heading = card?.querySelector('.video-title');
    const byline = card?.querySelector('.video-byline');
    if (heading && title) heading.textContent = title;
    if (byline && author) byline.textContent = `Video by ${author}. Use the player’s caption settings if you need subtitles.`;
  }

  function updateWatchLink(shell, id) {
    const link = (shell.closest('.video-card') || document).querySelector('.video-open-link');
    if (link && id) link.href = watchUrl(id);
  }

  function mount(shell) {
    if (shell.dataset.state) return;
    shell.dataset.state = 'loading';
    const course = shell.dataset.videoCourse || '';
    const candidates = LESSON_VIDEOS[course] || [];
    const lessonTitle = shell.dataset.videoLesson || '';
    const card = shell.closest('.video-card') || document;
    card.querySelectorAll('.video-lesson-search').forEach(link => { link.href = searchUrl(`${SEARCH_TERMS[course] || course} ${lessonTitle}`.trim()); });
    const primaryLink = shell.querySelector('.video-fallback-watch');
    if (primaryLink && candidates[0]) primaryLink.href = watchUrl(candidates[0]);

    if (!candidates.length) { showFallback(shell); return; }
    if (location.protocol === 'file:') {
      showFallback(shell, 'YouTube does not allow videos to play from a file opened directly. Start LearnEasy with “npm start” and open http://127.0.0.1:4173.');
      return;
    }

    loadApi().then(YT => {
      if (!shell.isConnected) return;
      const slot = document.createElement('div');
      slot.id = `lesson-video-slot-${++counter}`;
      shell.querySelector('.video-frame').appendChild(slot);
      let index = 0, player = null, timer = null, poll = null, finished = false;

      const giveUp = message => { finished = true; clearTimeout(timer); clearInterval(poll); updateWatchLink(shell, candidates[0]); showFallback(shell, message); };
      const next = () => {
        if (finished) return;
        if (!shell.isConnected) { finished = true; clearTimeout(timer); clearInterval(poll); return; } // page was re-rendered; a newer player owns the video now
        clearTimeout(timer);
        index += 1;
        if (index >= candidates.length) { giveUp(); return; }
        updateWatchLink(shell, candidates[index]);
        try { player.cueVideoById({ videoId: candidates[index], startSeconds: resumeAt.get(candidates[index]) || 0 }); }
        catch { giveUp(); return; }
        armTimer();
      };
      const armTimer = () => { clearTimeout(timer); timer = setTimeout(next, READY_TIMEOUT_MS); };

      try {
        player = new YT.Player(slot.id, {
          videoId: candidates[0],
          width: '100%', height: '100%',
          playerVars: {
            rel: 0, playsinline: 1, modestbranding: 1, cc_load_policy: 1,
            hl: uiLang(), cc_lang_pref: uiLang(), start: resumeAt.get(candidates[0]) || 0,
            origin: location.origin
          },
          events: {
            onReady: () => {
              clearTimeout(timer);
              const data = player.getVideoData?.() || {};
              setTitle(shell, data.title, data.author);
              updateWatchLink(shell, data.video_id || candidates[index]);
              shell.dataset.state = 'ready';
              poll = setInterval(() => {
                if (!shell.isConnected) { clearInterval(poll); return; }
                try { const t = Math.floor(player.getCurrentTime()); const id = player.getVideoData().video_id; if (id && t > 0) resumeAt.set(id, t); } catch { /* player not ready */ }
              }, 2000);
            },
            onStateChange: () => {
              const data = player.getVideoData?.() || {};
              if (data.title) setTitle(shell, data.title, data.author);
            },
            // 2 bad id, 5 html5 error, 100 removed/private, 101/150/153 embedding disabled or not allowed
            onError: () => next()
          }
        });
        armTimer();
      } catch { giveUp(); }
    }).catch(() => {
      if (shell.isConnected) showFallback(shell, 'The YouTube player could not be loaded. Check your internet connection, or open the video on YouTube.');
    });
  }

  window.mountLessonVideos = () => document.querySelectorAll('.video-shell').forEach(mount);
})();
