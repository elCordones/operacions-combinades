(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});

  const ALBUM_KEY = 'opcomb_v1_album';
  const VALID_THEMES = ['cosmos', 'lab', 'expedicio', 'codi', 'classic'];
  const VALID_COURSES = new Set(['5e', '6e', 'custom']);
  const VALID_MODES = new Set(['cascada', 'problemes']);

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
  }

  function createEmpty() {
    return {
      version: 1,
      unlocked: {}
    };
  }

  function sanitizeDate(val) {
    if (typeof val === 'string' && val.length > 0 && val.length <= 40 && !Number.isNaN(Date.parse(val))) {
      return val;
    }
    return new Date().toISOString();
  }

  function sanitizeAlbum(raw) {
    const clean = createEmpty();
    if (!isPlainObject(raw) || !isPlainObject(raw.unlocked)) {
      return clean;
    }
    for (const id of VALID_THEMES) {
      if (!Object.prototype.hasOwnProperty.call(raw.unlocked, id)) continue;
      const entry = raw.unlocked[id];
      if (!isPlainObject(entry)) continue;
      const rawCount = Number(entry.count);
      const count = Number.isInteger(rawCount) && rawCount >= 1 && rawCount <= 9999 ? rawCount : 1;
      clean.unlocked[id] = {
        unlockedAt: sanitizeDate(entry.unlockedAt),
        course: VALID_COURSES.has(entry.course) ? entry.course : '6e',
        mode: VALID_MODES.has(entry.mode) ? entry.mode : 'cascada',
        count
      };
    }
    return clean;
  }

  function loadAlbum() {
    try {
      if (!global.localStorage) return createEmpty();
      const raw = global.localStorage.getItem(ALBUM_KEY);
      if (!raw) return createEmpty();
      return sanitizeAlbum(JSON.parse(raw));
    } catch (_err) {
      return createEmpty();
    }
  }

  function saveAlbum(album) {
    const clean = sanitizeAlbum(album);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(ALBUM_KEY, JSON.stringify(clean));
      }
    } catch (_err) {
      // Ignora errors de quota o mode privat
    }
    return clean;
  }

  function recordUnlock(themeId, meta) {
    const album = loadAlbum();
    if (!VALID_THEMES.includes(themeId)) {
      return {
        isNewUnlock: false,
        totalUnlocked: Object.keys(album.unlocked).length,
        album
      };
    }
    const prev = Object.prototype.hasOwnProperty.call(album.unlocked, themeId) ? album.unlocked[themeId] : null;
    const course = meta && VALID_COURSES.has(meta.course) ? meta.course : prev ? prev.course : '6e';
    const mode = meta && VALID_MODES.has(meta.mode) ? meta.mode : prev ? prev.mode : 'cascada';

    album.unlocked[themeId] = {
      unlockedAt: prev ? prev.unlockedAt : new Date().toISOString(),
      course,
      mode,
      count: prev ? Math.min(9999, (prev.count || 1) + 1) : 1
    };

    const saved = saveAlbum(album);
    return {
      isNewUnlock: !prev,
      totalUnlocked: Object.keys(saved.unlocked).length,
      album: saved
    };
  }

  function mergeImportedAlbum(rawImported) {
    const imported = sanitizeAlbum(rawImported);
    const local = loadAlbum();

    for (const id of VALID_THEMES) {
      if (!Object.prototype.hasOwnProperty.call(imported.unlocked, id)) continue;
      const imp = imported.unlocked[id];
      const cur = Object.prototype.hasOwnProperty.call(local.unlocked, id) ? local.unlocked[id] : null;
      if (!cur) {
        local.unlocked[id] = imp;
      } else {
        const curTime = Date.parse(cur.unlockedAt);
        const impTime = Date.parse(imp.unlockedAt);
        const earliest =
          !Number.isNaN(impTime) && (Number.isNaN(curTime) || impTime < curTime)
            ? imp.unlockedAt
            : cur.unlockedAt;
        local.unlocked[id] = {
          unlockedAt: earliest,
          course: cur.course || imp.course,
          mode: cur.mode || imp.mode,
          count: Math.min(9999, Math.max(cur.count || 1, imp.count || 1))
        };
      }
    }

    return saveAlbum(local);
  }

  function clearAlbum() {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(ALBUM_KEY);
      }
    } catch (_err) {
      // Ignora
    }
  }

  OpComb.Album = {
    ALBUM_KEY,
    VALID_THEMES,
    createEmpty,
    sanitizeAlbum,
    loadAlbum,
    saveAlbum,
    recordUnlock,
    mergeImportedAlbum,
    clearAlbum
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
