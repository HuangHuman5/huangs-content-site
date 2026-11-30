(function () {
  // ---- Settings -----------------------------------------------------------
  // Manual fixes: "artist|album" (lowercase) -> image URL. Example:
  // 'tyler, the creator|igor': 'https://example.com/igor.jpg'
  var OVERRIDES = {};

  var CACHE_KEY = 'albumCoverCache.v2';   // bumped: clears old wrong matches
  var GAP_MS = 350;                       // pause between lookups (avoids rate limits)
  var RETRY_NULL_MS = 24 * 3600 * 1000;   // retry "not found" after a day
  // -------------------------------------------------------------------------

  var cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {} }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // One lookup at a time, with a small gap, so a big page doesn't get rate-limited
  var queue = Promise.resolve();
  function enqueue(fn) {
    var run = queue.then(fn);
    queue = run.catch(function () {}).then(function () { return sleep(GAP_MS); });
    return run;
  }

  function showPlaceholder(img) {
    if (img.parentNode) img.parentNode.classList.add('no-cover');
    img.remove();
  }

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function probe(url) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(true); };
      im.onerror = function () { resolve(false); };
      im.src = url;
    });
  }

  // Normalize names so "Igor (Deluxe)" matches "IGOR", "&" matches "and", etc.
  function norm(s) {
    s = String(s || '');
    var n = s.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\(.*?\)|\[.*?\]/g, ' ')
      .replace(/\s-\s(ep|single)\s*$/, ' ')
      .replace(/\b(deluxe|expanded|remastered|remaster|anniversary|edition|version)\b/g, ' ')
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    return n || s.toLowerCase().trim();   // keeps non-Latin titles usable
  }

  function artistParts(artist) {
    var parts = [norm(artist)];
    String(artist).split(/,|&|\band\b|\bfeat\.?|\bft\.?|\//i).forEach(function (p) {
      var n = norm(p);
      if (n && parts.indexOf(n) === -1) parts.push(n);
    });
    return parts.filter(Boolean);
  }

  function artistMatches(parts, candidate) {
    var c = norm(candidate);
    if (!c) return false;
    return parts.some(function (p) { return c.indexOf(p) !== -1 || p.indexOf(c) !== -1; });
  }

  function albumScore(want, have) {
    var h = norm(have);
    if (!h || !want) return 0;
    if (h === want) return 3;
    if (h.indexOf(want) === 0 || want.indexOf(h) === 0) return 2;
    return 0;
  }

  // Pick the best iTunes result: artist must match, album name must match closely
  function bestItunes(results, artist, album) {
    var parts = artistParts(artist), want = norm(album), best = null, bestScore = 0;
    results.forEach(function (r) {
      if (!r.artworkUrl100 || !artistMatches(parts, r.artistName)) return;
      var sc = albumScore(want, r.collectionName);
      if (sc < 2) return;
      // prefer higher score, then the shorter title (original over deluxe editions)
      if (sc > bestScore || (sc === bestScore && best &&
          (r.collectionName || '').length < (best.collectionName || '').length)) {
        best = r; bestScore = sc;
      }
    });
    return best ? best.artworkUrl100.replace('100x100bb', '500x500bb') : null;
  }

  function itunes(term, limit, artist, album) {
    var url = 'https://itunes.apple.com/search?media=music&entity=album&limit=' + limit +
              '&term=' + encodeURIComponent(term);
    return fetchJSON(url).then(function (d) { return bestItunes(d.results || [], artist, album); });
  }

  // Fallback: MusicBrainz + Cover Art Archive
  function musicBrainz(artist, album) {
    var q = 'releasegroup:"' + album.replace(/"/g, '') + '" AND artist:"' +
            artist.replace(/"/g, '') + '"';
    var url = 'https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=4&query=' +
              encodeURIComponent(q);
    return fetchJSON(url).then(function (d) {
      var parts = artistParts(artist), want = norm(album);
      var groups = (d['release-groups'] || []).filter(function (g) {
        var credit = (g['artist-credit'] || []).map(function (c) { return c.name; }).join(' ');
        return artistMatches(parts, credit) && albumScore(want, g.title) >= 2;
      });
      var i = 0;
      function next() {
        if (i >= groups.length) return null;
        var u = 'https://coverartarchive.org/release-group/' + groups[i++].id + '/front-500';
        return probe(u).then(function (ok) { return ok ? u : next(); });
      }
      return next();
    });
  }

  function find(artist, album) {
    var failed = false;
    function safe(p) { return p.catch(function () { failed = true; return null; }); }

    return safe(itunes(artist + ' ' + album, 10, artist, album))
      .then(function (a) { return a || safe(itunes(album, 25, artist, album)); })
      .then(function (a) { return a || safe(musicBrainz(artist, album)); })
      .then(function (a) { return { url: a, failed: failed }; });
  }

  function lookup(artist, album) {
    var key = (artist + '|' + album).toLowerCase();
    if (OVERRIDES[key]) return Promise.resolve(OVERRIDES[key]);

    var hit = cache[key];
    if (hit && (hit.u || Date.now() - hit.t < RETRY_NULL_MS)) return Promise.resolve(hit.u);

    return enqueue(function () { return find(artist, album); }).then(function (res) {
      // Don't remember "not found" if a request errored (rate limit / offline)
      if (res.url || !res.failed) {
        cache[key] = { u: res.url, t: Date.now() };
        save();
      }
      return res.url;
    });
  }

  window.fetchCover = function (img) {
    if (img.dataset.tried) return showPlaceholder(img);   // web cover also failed
    img.dataset.tried = '1';
    lookup(img.dataset.artist, img.dataset.album).then(function (url) {
      if (url) img.src = url; else showPlaceholder(img);
    });
  };

  // Catch images that failed before this script loaded
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.cover img[data-artist]').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0) window.fetchCover(img);
    });
  });
})();