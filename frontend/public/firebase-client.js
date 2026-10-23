(async () => {
  const config = window.LEARNEASY_FIREBASE_CONFIG || {};
  const configured = config.apiKey && !String(config.apiKey).startsWith('REPLACE_') && config.projectId && !String(config.projectId).startsWith('REPLACE_');
  const state = { configured: !!configured, user: null, profile: null, profileLoading: false, error: null, ready: false, auth: null };
  const apiBase = window.LEARNEASY_API_URL || location.origin;
  async function request(path, options = {}) {
    if (!state.user) throw new Error('Please sign in first.');
    const token = await state.user.getIdToken();
    const response = await fetch(`${apiBase}${path}`, { ...options, headers: { ...(options.body ? { 'content-type': 'application/json' } : {}), authorization: `Bearer ${token}`, ...(options.headers || {}) } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
    return data;
  }
  window.LEARNEASY_AUTH = { state, request, configured: !!configured };
  window.auth = async () => {
    if (!state.configured) { console.error('Add your Firebase web configuration to firebase-config.js to enable Google sign-in.'); return; }
    if (!state.auth) { console.error('Firebase is still loading. Please try again.'); return; }
    try { const { GoogleAuthProvider, signInWithPopup } = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js'); await signInWithPopup(state.auth, new GoogleAuthProvider()); }
    catch (error) { if(error?.code==='auth/popup-closed-by-user')console.info('Google sign-in was cancelled.');else console.error('Google sign-in failed:',error); }
  };
  window.signOut = async () => { if (state.auth) { const { signOut } = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js'); await signOut(state.auth); } };
  window.addEventListener('le-auth-change', async () => {
    const user = state.user;
    state.profile = null;
    state.error = null;
    state.profileLoading = !!user;
    window.render?.();
    if (!user) return;
    try {
      const profile = (await request('/api/me')).user;
      // A slow response for the previous login must never replace the current account's profile.
      if (state.user?.uid !== user.uid) return;
      state.profile = profile;
    }
    catch (error) {
      if (state.user?.uid !== user.uid) return;
      state.error = error;
      console.error('Could not load the signed-in account profile:',error);
    }
    state.profileLoading = false;
    window.dispatchEvent(new Event('le-profile-ready'));
    window.render?.();
  });
  if (!configured) { state.ready = true; window.dispatchEvent(new Event('le-auth-change')); return; }
  try {
    const [{ initializeApp }, authModule] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js')
    ]);
    state.auth = authModule.getAuth(initializeApp(config));
    authModule.onAuthStateChanged(state.auth, user => { window.resetLearnEasyUserData?.(); state.user = user; state.profile = null; state.profileLoading = !!user; state.error = null; state.ready = true; window.dispatchEvent(new Event('le-auth-change')); });
  } catch (error) { state.error = error; state.ready = true; console.error('Firebase could not initialize. Check firebase-config.js and the network connection:',error); window.dispatchEvent(new Event('le-auth-change')); }
})();

