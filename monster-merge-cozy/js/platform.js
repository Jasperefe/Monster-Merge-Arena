// Platform adapter: one game, different portal SDKs.
// window.PLATFORM is set in index.html by the build script: 'crazygames' | 'youtube' | 'local'

const SAVE_KEY = 'mma_save_cozy';

const READ_FAILED = Symbol('read failed');
function withTimeout(promise, ms, fallback) {
  return Promise.race([promise, new Promise((r) => setTimeout(() => r(fallback), ms))]);
}

// Hooks the game fills in so ads can pause the game and mute audio.
export const hooks = {
  onAdStart: () => {},
  onAdEnd: () => {},
  onPause: () => {},
  onResume: () => {},
  onAudioChange: (_enabled) => {},
};

// ---------------------------------------------------------------- Local (testing / own website)
// Level jumps (?test=N) only work on the private test copy and on a local dev server, never on the public link
const TEST_COPY = location.pathname.includes('/monster-merge-cozy/') || /^(localhost|127\.)/.test(location.hostname);
const TEST_LEVEL = TEST_COPY ? Math.max(0, Math.min(300, parseInt(new URLSearchParams(location.search).get('test') || '0', 10) || 0)) : 0;
function testSave(level) {
  const cap = level >= 120 ? 15 : level >= 100 ? 14 : level >= 80 ? 13 : level >= 60 ? 12 : level >= 40 ? 11 : 10;
  const t = (d) => Math.max(1, Math.min(cap, Math.round(Math.min(cap, 3 + level / 8)) - d));
  const board = [];
  [0, 0, 1, 0, 0].forEach((d, col) => board.push({ type: 'melee', tier: t(d), row: 0, col }));
  board.push({ type: 'melee', tier: t(1), row: 1, col: 2 });
  if (level >= 10) { board.push({ type: 'mage', tier: t(1), row: 1, col: 1 }); board.push({ type: 'mage', tier: t(1), row: 1, col: 3 }); }
  [1, 0, 0, 0, 1].forEach((d, col) => board.push({ type: 'ranged', tier: t(d), row: 2, col }));
  const tierSeen = {}; for (let i = 11; i <= cap; i++) tierSeen[i] = 1;
  const d = new Date();
  return {
    level, coins: 200 + level * 40, buys: { melee: 20, ranged: 15, mage: level >= 10 ? 8 : 0 }, board,
    discovered: { melee: t(0), ranged: t(0), mage: level >= 10 ? t(1) : 0 }, defeated: {}, mageUnlocked: level >= 10, tierSeen,
    guideSeen: true, elemSeen: {}, hellSeen: false, legend: false, foe: null,
    lastDaily: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, testFrom: level,
  };
}
const local = {
  name: 'local',
  hasRewarded: true,
  // Final boss mode: on in the web test build (the Playgama build has it too; CrazyGames/YouTube/Playhop do not)
  finalBoss: true,
  async init() {},
  firstFrameReady() {},
  gameReady() {},
  gameplayStart() {},
  gameplayStop() {},
  happyTime() {},
  async loadData() {
    // Test jump: ?test=150 starts at that level with a strong army, on a separate test save
    if (TEST_LEVEL) {
      try { const t = JSON.parse(localStorage.getItem(SAVE_KEY + '_test') || 'null'); if (t && t.testFrom === TEST_LEVEL) return t; } catch { /* ignore */ }
      return testSave(TEST_LEVEL);
    }
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; }
  },
  saveData(obj) {
    try { localStorage.setItem(TEST_LEVEL ? SAVE_KEY + '_test' : SAVE_KEY, JSON.stringify(TEST_LEVEL ? { ...obj, testFrom: TEST_LEVEL } : obj)); } catch { /* storage blocked */ }
  },
  async rewardedAd() {
    // Simulated ad for testing: always grants the reward.
    hooks.onAdStart();
    await new Promise((r) => setTimeout(r, 400));
    hooks.onAdEnd();
    return true;
  },
  async midgameAd() {},
  sendScore() {},
  isAudioEnabled() { return true; },
  // Test copy only: the report goes to the browser console, sharing opens the phone's own share window
  canReport: () => true,
  report(data) { console.log('[test] problem report', JSON.stringify(data)); return true; },
  canShare: () => true,
  async share(text) {
    if (!navigator.share) return true;
    try { await navigator.share({ text, url: location.href.split('?')[0] }); return true; } catch { return false; }
  },
};

// ---------------------------------------------------------------- CrazyGames (SDK v3)
const crazygames = {
  name: 'crazygames',
  hasRewarded: true,
  adCapped: true, // the SDK limits midgame ads itself (max 1 every 3 minutes)
  noMidAfterReward: true, // CrazyGames rule: no midgame right after a rewarded ad
  sdk: null,
  playing: false,
  async init() {
    const SDK = window.CrazyGames && window.CrazyGames.SDK;
    if (!SDK) return;
    try {
      await withTimeout(SDK.init(), 5000, null);
      this.sdk = SDK;
      this.sdk.game.loadingStart();
    } catch (e) { console.warn('CrazyGames SDK init failed', e); this.sdk = null; }
  },
  firstFrameReady() {},
  gameReady() { try { this.sdk && this.sdk.game.loadingStop(); } catch {} },
  gameplayStart() {
    if (this.playing) return;
    this.playing = true;
    try { this.sdk && this.sdk.game.gameplayStart(); } catch {}
  },
  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    try { this.sdk && this.sdk.game.gameplayStop(); } catch {}
  },
  happyTime() { try { this.sdk && this.sdk.game.happytime(); } catch {} },
  async loadData() {
    try {
      const raw = this.sdk ? this.sdk.data.getItem(SAVE_KEY) : localStorage.getItem(SAVE_KEY);
      return JSON.parse(raw || 'null');
    } catch { return null; }
  },
  saveData(obj) {
    try {
      const s = JSON.stringify(obj);
      if (this.sdk) this.sdk.data.setItem(SAVE_KEY, s); else localStorage.setItem(SAVE_KEY, s);
    } catch {}
  },
  requestAd(type) {
    return new Promise((resolve) => {
      if (!this.sdk) { resolve(type === 'rewarded' ? false : true); return; }
      let started = false;
      try {
        this.sdk.ad.requestAd(type, {
          adStarted: () => { started = true; hooks.onAdStart(); },
          adFinished: () => { if (started) hooks.onAdEnd(); resolve(true); },
          adError: () => { if (started) hooks.onAdEnd(); resolve(false); },
        });
      } catch { resolve(false); }
    });
  },
  rewardedAd() { return this.requestAd('rewarded'); },
  midgameAd() { return this.requestAd('midgame'); },
  sendScore() {},
  isAudioEnabled() { return true; },
};

// ---------------------------------------------------------------- YouTube Playables (via Mediacube)
const youtube = {
  name: 'youtube',
  hasRewarded: false,
  yt: null,
  loaded: false,
  async init() {
    const yt = window.ytgame;
    if (!yt) return;
    this.yt = yt;
    this.hasRewarded = !!(yt.ads && yt.ads.requestRewardedAd);
    try {
      yt.system.onPause(() => hooks.onPause());
      yt.system.onResume(() => hooks.onResume());
      yt.system.onAudioEnabledChange((on) => hooks.onAudioChange(on));
    } catch (e) { console.warn(e); }
  },
  firstFrameReady() { try { this.yt && this.yt.game.firstFrameReady(); } catch {} },
  gameReady() { try { this.yt && this.yt.game.gameReady(); } catch {} },
  gameplayStart() {},
  gameplayStop() {},
  happyTime() {},
  async loadData() {
    if (!this.yt) return local.loadData();
    try {
      const s = await this.yt.game.loadData();
      this.loaded = true;
      return s ? JSON.parse(s) : null;
    } catch (e) {
      console.warn('loadData failed', e);
      return null; // loaded stays false: we never overwrite a save we could not read
    }
  },
  saveData(obj) {
    if (!this.yt) return local.saveData(obj);
    if (!this.loaded) return; // YouTube rule: saveData only after loadData succeeded
    this.yt.game.saveData(JSON.stringify(obj)).catch((e) => console.warn('saveData failed', e));
  },
  async rewardedAd(rewardId = 'reward') {
    if (!this.yt || !this.hasRewarded) return false;
    hooks.onAdStart();
    try { return await this.yt.ads.requestRewardedAd(rewardId); }
    catch { return false; }
    finally { hooks.onAdEnd(); }
  },
  async midgameAd() {
    if (!this.yt || !this.yt.ads || !this.yt.ads.requestInterstitialAd) return;
    hooks.onAdStart();
    try { await this.yt.ads.requestInterstitialAd(); } catch {}
    finally { hooks.onAdEnd(); }
  },
  sendScore(value) {
    try { this.yt && this.yt.engagement.sendScore({ value: Math.floor(value) }); } catch {}
  },
  isAudioEnabled() {
    try { return this.yt ? this.yt.system.isAudioEnabled() : true; } catch { return true; }
  },
};

// ---------------------------------------------------------------- Playhop / Yandex Games
const playhop = {
  name: 'playhop',
  hasRewarded: true,
  ysdk: null,
  player: null,
  playing: false,
  lang: 'en',
  async init() {
    if (!window.YaGames) return;
    try {
      this.ysdk = await withTimeout(window.YaGames.init(), 8000, null);
      if (!this.ysdk) return;
      try { this.lang = this.ysdk.environment.i18n.lang || 'en'; } catch {}
      this.ysdk.on && this.ysdk.on('game_api_pause', () => hooks.onPause());
      this.ysdk.on && this.ysdk.on('game_api_resume', () => hooks.onResume());
      try { this.player = await withTimeout(this.ysdk.getPlayer({ scopes: false }), 5000, null); } catch { this.player = null; }
    } catch (e) { console.warn('Yandex SDK init failed', e); this.ysdk = null; }
  },
  firstFrameReady() {},
  gameReady() { try { this.ysdk && this.ysdk.features.LoadingAPI && this.ysdk.features.LoadingAPI.ready(); } catch {} },
  gameplayStart() {
    if (this.playing) return;
    this.playing = true;
    try { this.ysdk && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.start(); } catch {}
  },
  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    try { this.ysdk && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.stop(); } catch {}
  },
  happyTime() {},
  async loadData() {
    if (this.player) {
      try {
        const d = await this.player.getData(['save']);
        if (d && d.save) return d.save;
      } catch {}
    }
    return local.loadData();
  },
  saveData(obj) {
    local.saveData(obj); // also keep a local copy
    if (this.player) { try { this.player.setData({ save: obj }, false); } catch {} }
  },
  rewardedAd() {
    return new Promise((resolve) => {
      if (!this.ysdk) { resolve(false); return; }
      let rewarded = false;
      try {
        this.ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: () => hooks.onAdStart(),
            onRewarded: () => { rewarded = true; },
            onClose: () => { hooks.onAdEnd(); resolve(rewarded); },
            onError: () => { hooks.onAdEnd(); resolve(false); },
          },
        });
      } catch { resolve(false); }
    });
  },
  midgameAd() {
    return new Promise((resolve) => {
      if (!this.ysdk) { resolve(); return; }
      let opened = false;
      try {
        this.ysdk.adv.showFullscreenAdv({
          callbacks: {
            onOpen: () => { opened = true; hooks.onAdStart(); },
            onClose: () => { if (opened) hooks.onAdEnd(); resolve(); },
            onError: () => { if (opened) hooks.onAdEnd(); resolve(); },
            onOffline: () => resolve(),
          },
        });
      } catch { resolve(); }
    });
  },
  sendScore() {},
  isAudioEnabled() { return true; },
};

// ---------------------------------------------------------------- Playgama (Playgama Bridge SDK, bundled in the zip)
const playgama = {
  name: 'playgama',
  hasRewarded: true,
  finalBoss: true, // hell mode from level 100 and Voidlord Eternus at level 150
  adCapped: true, // Bridge enforces the minimum delay between interstitials itself
  bridge: null,
  playing: false,
  lang: 'en',
  pending: null,
  async init() {
    const b = window.bridge;
    if (!b) return;
    try {
      await withTimeout(b.initialize(), 8000, null);
      this.bridge = b;
      try { this.lang = (b.platform.language || 'en').slice(0, 2); } catch {}
      this.hasRewarded = !!b.advertisement.isRewardedSupported;
      b.platform.on('pause_state_changed', (isPaused) => (isPaused ? hooks.onPause() : hooks.onResume()));
      b.platform.on('audio_state_changed', (on) => hooks.onAudioChange(on));
      // One listener for all ad states; the open request (if any) handles them
      b.advertisement.on('interstitial_state_changed', (st) => this.pending && this.pending.kind === 'i' && this.pending.on(st));
      b.advertisement.on('rewarded_state_changed', (st) => this.pending && this.pending.kind === 'r' && this.pending.on(st));
    } catch (e) { console.warn('Playgama Bridge init failed', e); this.bridge = null; }
  },
  loadingProgress(p) { try { this.bridge && this.bridge.platform.setLoadingProgress(Math.round(p)); } catch {} },
  firstFrameReady() {},
  gameReady() { try { this.bridge && this.bridge.platform.sendMessage('game_ready'); } catch {} },
  gameplayStart() {
    if (this.playing) return;
    this.playing = true;
    try { this.bridge && this.bridge.platform.sendMessage('gameplay_started'); } catch {}
  },
  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    try { this.bridge && this.bridge.platform.sendMessage('gameplay_stopped'); } catch {}
  },
  happyTime() {},
  // Playgama rule: progress is saved ONLY through Bridge storage (no localStorage),
  // and not written too often: saves are batched and flushed when the page hides.
  async loadData() {
    if (!this.bridge) return null;
    // Slow or failing storage must never look like "new player": try 3 times, and until a read works nothing is written
    for (const ms of [6000, 6000, 8000]) {
      const d = await this.readSave(ms);
      if (d !== READ_FAILED) { this.readOk = true; this.keepBackup(d); return d; }
    }
    return null;
  },
  readOk: false,
  async readSave(ms) {
    try {
      const d = await withTimeout(this.bridge.storage.get(SAVE_KEY), ms, READ_FAILED);
      if (d === READ_FAILED) return READ_FAILED;
      const obj = typeof d === 'string' ? JSON.parse(d) : d;
      return obj && obj.level ? obj : null;
    } catch { return READ_FAILED; }
  },
  // One safety copy of the progress as it was before this version
  keepBackup(obj) {
    if (!obj || obj.cozy) return;
    try { this.bridge.storage.set(SAVE_KEY + '_before_cozy', JSON.stringify(obj)).catch(() => {}); } catch {}
  },
  saveTimer: null,
  pendingSave: null,
  saveData(obj) {
    if (!this.bridge) return;
    this.pendingSave = JSON.stringify(obj);
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => this.flushSave(), 2000);
    if (!this.flushHooked) {
      this.flushHooked = true;
      const flush = () => this.flushSave();
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      window.addEventListener('pagehide', flush);
    }
  },
  flushSave() {
    clearTimeout(this.saveTimer); this.saveTimer = null;
    if (!this.bridge || this.pendingSave === null) return;
    if (!this.readOk) { this.checkThenSave(); return; }
    const data = this.pendingSave; this.pendingSave = null;
    try { this.bridge.storage.set(SAVE_KEY, data).catch(() => {}); } catch {}
  },
  // The save could not be read at the start: read again first, and never write over progress that is further along
  async checkThenSave() {
    if (this.checking || this.locked) return;
    this.checking = true;
    const old = await this.readSave(8000);
    this.checking = false;
    if (old === READ_FAILED) return; // try again with the next save
    if (old && old.level >= JSON.parse(this.pendingSave || '{"level":0}').level) { this.locked = true; this.pendingSave = null; return; }
    this.readOk = true; this.flushSave();
  },
  // Wraps a Bridge ad call into a promise; resolves true only when a rewarded ad paid out
  showAd(kind, placement) {
    return new Promise((resolve) => {
      if (!this.bridge) { resolve(false); return; }
      let opened = false, rewarded = false, done = false, heard = false;
      const finish = (v) => { if (done) return; done = true; this.pending = null; if (opened) hooks.onAdEnd(); resolve(v); };
      this.pending = {
        kind,
        on: (st) => {
          heard = true;
          if (st === 'opened' && !opened) { opened = true; hooks.onAdStart(); }
          else if (st === 'rewarded') rewarded = true;
          else if (st === 'closed') finish(kind === 'r' ? rewarded : true);
          else if (st === 'failed') finish(false);
        },
      };
      // Anti-freeze: when the Bridge skips an interstitial (too soon after the last one) it may send
      // no event at all, so don't wait: carry on after 1.5 s of silence. An ad that started loading
      // gets up to 10 s to open, and an open ad up to 75 s (interstitial) / 120 s (rewarded) to close.
      setTimeout(() => { if (!heard) finish(false); }, kind === 'i' ? 1500 : 4000);
      setTimeout(() => { if (!opened) finish(false); }, 10000);
      setTimeout(() => finish(kind === 'r' ? rewarded : true), kind === 'i' ? 75000 : 120000);
      try {
        if (kind === 'r') this.bridge.advertisement.showRewarded(placement);
        else this.bridge.advertisement.showInterstitial(placement);
      } catch { finish(false); }
    });
  },
  rewardedAd(id = 'reward') { return this.showAd('r', id); },
  // Forced ads: at most one every 2.5 minutes and none in the first 3 minutes (kept here too, in case the
  // Bridge config is not applied). Rewarded ads are optional and not limited.
  bootAt: Date.now(),
  lastInterstitial: 0,
  async midgameAd() {
    const now = Date.now();
    if (now - this.bootAt < 180000 || now - this.lastInterstitial < 150000) return;
    this.lastInterstitial = now;
    await this.showAd('i', 'level_break');
  },
  sendScore(level) { try { this.bridge && this.bridge.platform.sendMessage('level_completed', { level }); } catch {} },
  isAudioEnabled() { try { return this.bridge ? this.bridge.platform.isAudioEnabled !== false : true; } catch { return true; } },
  waitForSdk: true, // nothing loads before the Bridge is ready
  // Problem reports go to Playgama's own game statistics (no outside server, no typed text: Playgama rules)
  canReport() { try { return !!(this.bridge && this.bridge.analytics && this.bridge.analytics.send); } catch { return false; } },
  report(data) {
    try { this.bridge.analytics.send('problem_report', { ...data, save_read: this.readOk }); return true; } catch { return false; }
  },
  // Sharing: only on Playgama's own site and only where it says the share window exists
  canShare() { try { return !!(this.bridge && this.bridge.platform.id === 'playgama' && this.bridge.social.isShareSupported); } catch { return false; } },
  async share(text) {
    try { await this.bridge.social.share({ text, url: 'https://playgama.com/game/monster-merge-arena' }); return true; } catch { return false; }
  },
  // Optional sign-in (never forced): only shown where the platform supports it
  canSignIn() {
    try { return !!(this.bridge && this.bridge.player.isAuthorizationSupported && !this.bridge.player.isAuthorized); } catch { return false; }
  },
  async signIn() {
    if (!this.bridge) return false;
    try { await this.bridge.player.authorize(); } catch { return false; }
    try { return !!this.bridge.player.isAuthorized; } catch { return false; }
  },
};

// ---------------------------------------------------------------- GamePix (SDK v3, manual lifecycle)
const gamepix = {
  name: 'gamepix',
  hasRewarded: true,
  finalBoss: true, // hell mode from level 100 and Voidlord Eternus at level 150 (same as Playgama)
  g: null,
  lastP: 0,
  ready: false,
  started: false,
  lang: 'en',
  async init() {
    const g = window.GamePix;
    if (!g) return;
    this.g = g;
    // Required handlers; they may fire more than once (our handlers are idempotent)
    try { g.events.on('pause', () => hooks.onPause()); g.events.on('resume', () => hooks.onResume()); } catch {}
    try { g.events.on('soundOff', () => hooks.onAudioChange(false)); g.events.on('soundOn', () => hooks.onAudioChange(true)); } catch {}
    try { this.lang = (g.lang() || 'en').slice(0, 2); } catch {}
  },
  loadingProgress(p) {
    const v = Math.max(this.lastP, Math.min(100, Math.round(p)));
    this.lastP = v;
    try { this.g && this.g.lifecycle.loading(v); } catch {}
  },
  firstFrameReady() {},
  async gameReady() {
    if (!this.g || this.ready) return;
    this.loadingProgress(100);
    try { await withTimeout(this.g.lifecycle.loaded(), 8000, null); } catch {}
    this.ready = true;
  },
  gameplayStart() {
    if (this.started || !this.g) return;
    this.started = true;
    try { this.g.lifecycle.gameStart(); } catch {}
  },
  gameplayStop() {},
  happyTime() { try { this.ready && this.g.happyMoment('level_won'); } catch {} },
  // GamePix syncs localStorage itself (read known keys only)
  async loadData() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; } },
  saveData(obj) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(obj)); } catch {} },
  async showAd(kind) {
    if (!this.g) return false;
    hooks.onAdStart();
    let r = null;
    try {
      const call = kind === 'r' ? this.g.ads.reward() : this.g.ads.interstitial();
      r = await withTimeout(call, kind === 'r' ? 120000 : 75000, { success: false });
    } catch { r = { success: false }; }
    hooks.onAdEnd();
    return !!(r && r.success);
  },
  rewardedAd() { return this.showAd('r'); },
  async midgameAd() { await this.showAd('i'); },
  sendScore() {},
  isAudioEnabled() { return true; },
};

const all = { local, crazygames, youtube, playhop, playgama, gamepix };
export const platform = all[window.PLATFORM] || local;
export function detectLanguage() {
  if (platform.lang) return platform.lang;
  return (navigator.language || 'en').slice(0, 2);
}
