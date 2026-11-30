---
layout: default
title: Albums
---
<p class="small"><span id="album-count">{{ site.data.albums | size }}</span> of {{ site.data.albums | size }} albums shown</p>

<div class="album-tools">
  <input id="album-search" type="search" placeholder="Search albums or artists…" aria-label="Search albums">
  <select id="album-sort" aria-label="Sort albums">
    <option value="index">CSV order</option>
    <option value="rating">Rating (high to low)</option>
    <option value="album">Album (A–Z)</option>
    <option value="artist">Artist (A–Z)</option>
  </select>
</div>

<ul class="album-grid" id="album-grid">
  {% for a in site.data.albums %}
    {% capture slug %}{{ a.artist | slugify }}-{{ a.album | slugify }}{% endcapture %}
    <li class="album-card"
        data-index="{{ forloop.index }}"
        data-rating="{{ a.rating }}"
        data-album="{{ a.album | downcase | escape }}"
        data-artist="{{ a.artist | downcase | escape }}">
      <div class="cover">
        <img src="{{ '/album-covers/' | append: slug | append: '.jpg' | relative_url }}"
             alt="{{ a.album | escape }} cover" loading="lazy"
             onerror="this.parentNode.classList.add('no-cover');this.remove()">
        <span class="placeholder" aria-hidden="true">♪</span>
        <span class="badge">{{ a.rating }}</span>
      </div>
      <div class="album">{{ a.album }}</div>
      <div class="artist">{{ a.artist }}</div>
    </li>
  {% endfor %}
</ul>

<script>
(function () {
  var grid = document.getElementById('album-grid');
  var cards = Array.prototype.slice.call(grid.children);
  var search = document.getElementById('album-search');
  var sort = document.getElementById('album-sort');
  var count = document.getElementById('album-count');

  function num(c) { var n = parseFloat(c.dataset.rating); return isNaN(n) ? -Infinity : n; }
  var cmp = {
    index: function (a, b) { return a.dataset.index - b.dataset.index; },
    rating: function (a, b) { return num(b) - num(a) || a.dataset.index - b.dataset.index; },
    album: function (a, b) { return a.dataset.album.localeCompare(b.dataset.album); },
    artist: function (a, b) { return a.dataset.artist.localeCompare(b.dataset.artist) || a.dataset.album.localeCompare(b.dataset.album); }
  };

  function update() {
    var q = search.value.trim().toLowerCase(), shown = 0;
    cards.sort(cmp[sort.value]).forEach(function (c) {
      var hit = !q || c.dataset.album.indexOf(q) > -1 || c.dataset.artist.indexOf(q) > -1;
      c.hidden = !hit;
      if (hit) shown++;
      grid.appendChild(c);
    });
    count.textContent = shown;
  }
  search.addEventListener('input', update);
  sort.addEventListener('change', update);
})();
</script>
