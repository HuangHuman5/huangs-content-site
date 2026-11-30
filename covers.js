(function () {
  var CACHE_KEY = 'albumCoverCache.v1';
  var cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch (e) {}

  function save() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
  }

  function showPlaceholder(img) {
    img.parentNode.classList.add('no-cover');
    img.remove();
  }

  function lookup(artist, album) {
    var key = (artist + '|' + album).toLowerCase();
    if (key in cache) return Promise.resolve(cache[key]);
    var url = 'https://itunes.apple.com/search?media=music&entity=album&limit=5&term=' +
              encodeURIComponent(artist + ' ' + album);
    return fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var results = data.results || [];
        var wanted = album.toLowerCase();
        var hit = results.find(function (x) {
          return (x.collectionName || '').toLowerCase().indexOf(wanted) !== -1;
        }) || results[0];
        var art = hit && hit.artworkUrl100
          ? hit.artworkUrl100.replace('100x100bb', '400x400bb') : null;
        cache[key] = art;
        save();
        return art;
      })
      .catch(function () { return null; });
  }

  window.fetchCover = function (img) {
    if (img.dataset.tried) return showPlaceholder(img);
    img.dataset.tried = '1';
    lookup(img.dataset.artist, img.dataset.album).then(function (art) {
      if (art) img.src = art; else showPlaceholder(img);
    });
  };

  // Catch images that failed before this script loaded
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.cover img[data-artist]').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0) window.fetchCover(img);
    });
  });
})();