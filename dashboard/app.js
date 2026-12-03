/* PeerMark Radar dashboard: renders window.RADAR (written by main.ts as data.js). No fetch, no network. */
(function () {
  'use strict';
  var R = window.RADAR;
  var main = document.getElementById('board');
  if (!R || !main) return;

  var params = new URLSearchParams(location.search);
  var state = {
    q: '',
    category: params.get('category') || '',
    confidence: '',
    origin: '',
    sort: 'implied',
    selected: null,
  };

  function money(n) {
    if (n === null || n === undefined) return '—';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    /* The snapshot's change_7d is already a percentage (the model's growth_pct uses it as one). */
    if (n === null || n === undefined) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function mult(n) { return '×' + Number(n).toFixed(2); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.firstElementChild;
  }

  var totalImplied = R.rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
  var categories = [];
  R.rows.forEach(function (r) { if (r.category && categories.indexOf(r.category) < 0) categories.push(r.category); });
  categories.sort();

  /* ---------- header ---------- */
  var header = el(
    '<header>' +
    '<div class="eyebrow">PeerMark Radar · model ' + esc(R.model_version) + '</div>' +
    '<h1>Token launches, <span class="thin">priced by their peers.</span></h1>' +
    '<p class="lede">Every protocol here has <b>no token yet</b>. PeerMark prices each one the way the market already ' +
    'prices its launched competitors: the <b>median market-cap/TVL multiple of its own category</b>, shrunk toward the ' +
    'global median when the category is thin, then adjusted for 7-day TVL growth, age and chain reach. ' +
    'The grade on each row counts the peers behind the price — <b>A</b> is market-backed, <b>C</b> is a stretch.</p>' +
    '<div class="stats">' +
    '<div class="stat"><div class="v">' + R.board_size + '</div><div class="k">Protocols ranked</div></div>' +
    '<div class="stat"><div class="v">' + R.watchlist_size + '</div><div class="k">Watchlist covered</div></div>' +
    '<div class="stat"><div class="v">' + R.early_size + '</div><div class="k">Early finds</div></div>' +
    '<div class="stat"><div class="v">' + money(totalImplied) + '</div><div class="k">Combined implied value</div></div>' +
    '<div class="stat"><div class="v">' + mult(R.global_multiple) + '</div><div class="k">Global peer multiple</div></div>' +
    '<div class="stat"><div class="v">' + esc(R.as_of) + '</div><div class="k">Snapshot date</div></div>' +
    '</div></header>'
  );
  main.appendChild(header);

  /* ---------- controls ---------- */
  var controls = el(
    '<div class="controls">' +
    '<input type="search" id="q" placeholder="Search protocols…" aria-label="Search protocols">' +
    '<label>Category <select id="fcat"><option value="">All categories</option>' +
    categories.map(function (c) { return '<option' + (state.category === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
    '</select></label>' +
    '<label>Grade <select id="fconf"><option value="">Any grade</option><option value="A">A — 5+ peers</option><option value="B">B — 2–4 peers</option><option value="C">C — thin</option></select></label>' +
    '<label>Source <select id="forig"><option value="">Board + early</option><option value="w">Watchlist only</option><option value="e">Early finds only</option></select></label>' +
    '<label>Sort <select id="fsort"><option value="implied">Implied value</option><option value="tvl">TVL</option><option value="growth">7d TVL change</option><option value="peer">Peer multiple</option></select></label>' +
    '<span class="count" id="count"></span>' +
    '</div>'
  );
  main.appendChild(controls);

  var tableWrap = el('<div id="twrap"></div>');
  main.appendChild(tableWrap);
  var detailWrap = el('<div id="dwrap"></div>');
  main.appendChild(detailWrap);

  function filtered() {
    var rows = R.rows.filter(function (r) {
      if (state.q && r.name.toLowerCase().indexOf(state.q) < 0 && r.slug.indexOf(state.q) < 0) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.confidence && r.confidence !== state.confidence) return false;
      if (state.origin === 'w' && !r.watchlist) return false;
      if (state.origin === 'e' && r.watchlist) return false;
      return true;
    });
    var key = { implied: 'implied_value_usd', tvl: 'tvl_usd', peer: 'peer_multiple' }[state.sort];
    rows.sort(function (a, b) {
      if (state.sort === 'growth') return (b.change_7d || 0) - (a.change_7d || 0);
      return b[key] - a[key];
    });
    return rows;
  }

  function renderTable() {
    var rows = filtered();
    document.getElementById('count').textContent = rows.length + ' of ' + R.rows.length + ' shown';
    var html = '<table><thead><tr>' +
      '<th class="l">#</th><th class="l">Protocol</th><th class="l hideS">Chains</th><th>TVL</th>' +
      '<th class="hideS">7d</th><th>Peer multiple</th><th>Implied value</th><th>Grade</th></tr></thead><tbody>';
    rows.slice(0, 400).forEach(function (r) {
      html += '<tr data-slug="' + esc(r.slug) + '"' + (state.selected === r.slug ? ' class="sel"' : '') + '>' +
        '<td class="l">' + r.rank + '</td>' +
        '<td class="l"><span class="name">' + esc(r.name) + '</span>' +
        (r.watchlist ? '<span class="tag w">WATCHLIST</span>' : '<span class="tag e">EARLY</span>') +
        '<div class="sub">' + esc(r.category || 'Uncategorised') + '</div></td>' +
        '<td class="l hideS">' + esc(r.chains.slice(0, 2).join(', ')) + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td>' + money(r.tvl_usd) + '</td>' +
        '<td class="hideS ' + ((r.change_7d || 0) >= 0 ? 'pos' : 'neg') + '">' + pct(r.change_7d) + '</td>' +
        '<td>' + mult(r.peer_multiple) + ' <span class="sub">(' + r.peer_comps + ' peers)</span></td>' +
        '<td class="implied">' + money(r.implied_value_usd) + '</td>' +
        '<td><span class="chip ' + r.confidence + '">' + r.confidence + '</span></td></tr>';
    });
    html += '</tbody></table>';
    tableWrap.innerHTML = html;
    Array.prototype.forEach.call(tableWrap.querySelectorAll('tr[data-slug]'), function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug'), true); });
    });
  }

  function stepParts(s) {
    var m = /^(.*)\sCost:\s*(.*?)\.\sTime:\s*(.*?)\.?\s*$/.exec(s);
    if (!m) return { text: s, ct: '' };
    return { text: m[1], ct: 'Cost: ' + m[2] + ' · Time: ' + m[3] };
  }

  function openDetail(slug, scroll) {
    var r = null;
    R.rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) return;
    state.selected = slug;
    renderTable();
    var steps = r.farm_steps.map(function (s) {
      var p = stepParts(s);
      return '<li>' + esc(p.text) + (p.ct ? '<span class="ct">' + esc(p.ct) + '</span>' : '') + '</li>';
    }).join('');
    var confText = r.confidence === 'A'
      ? 'Grade A — priced from ' + r.peer_comps + ' launched peers in ' + (r.category || 'its category') + '. The strongest evidence this board offers.'
      : r.confidence === 'B'
        ? 'Grade B — priced from ' + r.peer_comps + ' launched peers, shrunk toward the global median. Directionally useful, not precise.'
        : 'Grade C — ' + (r.peer_comps === 0 ? 'no launched peers in its category, so the global median multiple carries the price' : 'a single launched peer, heavily shrunk toward the global median') + '. Treat the number as a flag to investigate, not a valuation.';
    detailWrap.innerHTML =
      '<div class="detail" id="detail"><h2>' + esc(r.name) + '</h2>' +
      '<div class="meta">Rank #' + r.rank + ' · ' + esc(r.category || 'Uncategorised') + ' · ' +
      (r.watchlist ? 'Watchlist' : 'Early find') + ' · on ' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') +
      (r.listed_at ? ' · tracked since ' + esc(r.listed_at) : '') + (r.age_days !== null ? ' (' + r.age_days + ' days)' : '') + '</div>' +
      '<div class="grid"><div class="card"><h3>How the price is built</h3><div class="waterfall">' +
      '<div class="row"><span>TVL</span><span>' + money(r.tvl_usd) + '</span></div>' +
      '<div class="row"><span>× peer multiple (' + r.peer_comps + ' ' + esc(r.category || '') + ' peers)</span><span>' + mult(r.peer_multiple) + '</span></div>' +
      '<div class="row"><span>× growth (7d TVL ' + pct(r.change_7d) + ')</span><span>' + mult(r.growth_multiplier) + '</span></div>' +
      '<div class="row"><span>× maturity (age)</span><span>' + mult(r.maturity_multiplier) + '</span></div>' +
      '<div class="row"><span>× reach (' + r.chains.length + ' chains)</span><span>' + mult(r.chain_multiplier) + '</span></div>' +
      '<div class="row tot"><span>Implied launch value</span><span>' + money(r.implied_value_usd) + '</span></div>' +
      '</div><p class="note" style="color:var(--muted);margin:10px 0 0">' + confText + '</p></div>' +
      '<div class="card"><h3>Farm plan</h3><ol class="farm">' + steps + '</ol></div>' +
      '</div></div>';
    if (scroll) document.getElementById('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- peer table ---------- */
  var compsHtml = '<section class="block"><h2>The peer table</h2>' +
    '<p class="note">Every multiple on the board comes from this table: the launched protocols in the snapshot, grouped by category. ' +
    'A category\'s used multiple is its median shrunk toward the global median (' + mult(R.global_multiple) + ') by ' + R.model.shrink_k +
    ' phantom peers, so a category with two lucky comps cannot price a hundred protocols.</p>' +
    '<table><thead><tr><th class="l">Category</th><th>Launched peers</th><th>Median multiple</th><th>Used multiple</th></tr></thead><tbody>';
  R.comps.forEach(function (c) {
    compsHtml += '<tr><td class="l">' + esc(c.category) + '</td><td>' + c.comps + '</td><td>' + mult(c.median_multiple) + '</td><td class="implied">' + mult(c.used_multiple) + '</td></tr>';
  });
  compsHtml += '</tbody></table></section>';
  main.appendChild(el(compsHtml));

  /* ---------- live view ---------- */
  var liveHtml = '<section class="block"><h2>Already launched</h2>' +
    '<p class="note">The snapshot\'s biggest live tokens, for scale. These are the market\'s own values — and the raw material of the peer table above.</p>' +
    '<table><thead><tr><th class="l">Protocol</th><th class="l hideS">Category</th><th>TVL</th><th>Market cap</th><th>Market multiple</th><th class="hideS">7d</th></tr></thead><tbody>';
  R.live.forEach(function (p) {
    liveHtml += '<tr><td class="l"><span class="name">' + esc(p.name) + '</span></td>' +
      '<td class="l hideS">' + esc(p.category || '') + '</td><td>' + money(p.tvl_usd) + '</td><td>' + money(p.mcap_usd) + '</td>' +
      '<td>' + (p.mcap_usd && p.tvl_usd ? mult(p.mcap_usd / p.tvl_usd) : '—') + '</td>' +
      '<td class="hideS ' + ((p.change_7d || 0) >= 0 ? 'pos' : 'neg') + '">' + pct(p.change_7d) + '</td></tr>';
  });
  liveHtml += '</tbody></table></section>';
  main.appendChild(el(liveHtml));

  /* ---------- footer ---------- */
  main.appendChild(el(
    '<footer><p><b>Method, in one breath.</b> implied = TVL × peer multiple × growth × maturity × reach. ' +
    'Growth clamps the 7-day TVL change to [' + R.model.growth_floor + '%, +' + R.model.growth_cap + '%] and weights it ' + R.model.growth_weight + '; ' +
    'maturity runs ' + R.model.maturity_floor + '–' + (R.model.maturity_floor + R.model.maturity_range).toFixed(2) + ' over ' + R.model.maturity_days + ' days; ' +
    'reach adds ' + (R.model.chain_bonus * 100) + '% per extra chain, up to ' + R.model.chain_bonus_cap + '.</p>' +
    '<p>An implied value is this model\'s claim about what a launch would be worth if the protocol\'s record stayed as it is. ' +
    'It is not a prediction that a token will be issued, or when, and it is not financial advice. Farm plans are checklists, not endorsements: ' +
    'a protocol can always decide its early users get nothing.</p>' +
    '<p>Snapshot: ' + esc(R.source) + ' · as of ' + esc(R.as_of) + ' · TVL floor ' + money(R.floor_usd) + ' · model ' + esc(R.model_version) + '.</p></footer>'
  ));

  /* ---------- wiring ---------- */
  document.getElementById('q').addEventListener('input', function (e) { state.q = e.target.value.toLowerCase(); renderTable(); });
  document.getElementById('fcat').addEventListener('change', function (e) { state.category = e.target.value; renderTable(); });
  document.getElementById('fconf').addEventListener('change', function (e) { state.confidence = e.target.value; renderTable(); });
  document.getElementById('forig').addEventListener('change', function (e) { state.origin = e.target.value; renderTable(); });
  document.getElementById('fsort').addEventListener('change', function (e) { state.sort = e.target.value; renderTable(); });

  renderTable();
  main.setAttribute('aria-busy', 'false');

  /* ---------- screenshot hooks ---------- */
  var shot = params.get('shot');
  if (shot === 'detail') {
    var slug = params.get('slug');
    if (!slug) {
      var top = R.rows.filter(function (r) { return r.category !== 'CEX'; })[0];
      slug = top ? top.slug : (R.rows[0] && R.rows[0].slug);
    }
    if (slug) openDetail(slug, false);
  }
  window.__shotReady = true;
})();
