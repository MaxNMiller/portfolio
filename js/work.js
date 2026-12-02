/* ==========================================================================
   work.js — renders the Work section from js/data/projects.js
   Nothing in here needs editing to add or change a project.
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.WORK;
  if (!DATA) return;

  /* ---------------------------------------------------------------- utils */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Minimal inline markdown: **bold**, *italic*, `code`, [text](href).
  // Input is escaped first, so authored HTML is never executed.
  function inline(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
               '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function lockGlyph() {
    return '<svg class="wk-lock" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="none" stroke="currentColor" stroke-width="2" ' +
      'd="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v10H5z"/></svg>';
  }

  // A category with `locked: true` in the data file is shown as a sealed
  // placeholder: no cards, no case studies, unreachable by deep link.
  function isLocked(categoryId) {
    var cat = DATA.categories.filter(function (c) { return c.id === categoryId; })[0];
    return !!(cat && cat.locked);
  }

  // `hidden: true` on a project or its category removes it from the page
  // entirely, including deep links. Delete the line to bring it back.
  function isHidden(project) {
    var cat = DATA.categories.filter(function (c) { return c.id === project.category; })[0];
    return !!(project.hidden || (cat && cat.hidden));
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // '3 / 4' -> true, '16 / 9' -> false
  function isPortrait(ratio) {
    if (!ratio) return false;
    var p = String(ratio).split('/');
    var w = parseFloat(p[0]), h = parseFloat(p[1]);
    return w > 0 && h > 0 && w / h < 1;
  }

  // Stable pseudo-random hue per project, for the fallback plate.
  function hueOf(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
    return 200 + (h % 28); // stay in the site's blue range
  }

  function initials(title) {
    // "Forge: Learn Metal" is really named "Forge" — the subtitle isn't part
    // of the mark, so drop anything after a colon or dash before abbreviating.
    var name = title.split(/[:\u2014-]/)[0];
    var w = name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
    if (w.length > 1) return (w[0][0] + w[1][0]).toUpperCase();
    return ((w[0] || '?').slice(0, 2)).toUpperCase();
  }

  /* ----------------------------------------------------------------- media */

  /* Builds a media box that never crops awkwardly:
     - fit:'cover'   crops to the frame, honouring `focal`
     - fit:'contain' shows the whole image, with a blurred copy behind it so
                     the letterbox reads as depth of field, not dead space
     - no cover      a generated plate instead of a broken image           */
  function media(project, opts) {
    opts = opts || {};
    var cover = project.cover;
    // A cover may pin its own frame shape — a tall UI screenshot shrinks to
    // nothing inside the wide default frame a featured card would give it.
    var ratio = (cover && cover.ratio) || opts.ratio || '16 / 9';

    if (!cover || !cover.src) {
      var hue = hueOf(project.id || project.title);
      return '<div class="wk-media wk-media--plate" style="--ratio:' + ratio +
             ';--plate-h:' + hue + '" aria-hidden="true">' +
             '<span class="wk-plate__grid"></span>' +
             '<span class="wk-plate__mark">' + esc(initials(project.title)) + '</span>' +
             '</div>';
    }

    var fit = cover.fit === 'contain' ? 'contain' : 'cover';
    var src = esc(cover.src);
    var small = cover.small ? esc(cover.small) : null;
    var srcset = small && !opts.large
      ? ' srcset="' + small + ' 640w, ' + src + ' 1200w" sizes="' + (opts.sizes || '(max-width: 760px) 92vw, 420px') + '"'
      : '';
    var focal = fit === 'cover' && cover.focal ? ' style="object-position:' + esc(cover.focal) + '"' : '';

    return '<div class="wk-media wk-media--' + fit + '" style="--ratio:' + ratio + '">' +
      (fit === 'contain'
        ? '<img class="wk-media__backdrop" src="' + src + '" alt="" aria-hidden="true">'
        : '') +
      '<img class="wk-media__img" src="' + src + '"' + srcset +
      ' alt="' + esc(cover.alt || project.title) + '" loading="lazy" decoding="async"' + focal + '>' +
      '</div>';
  }

  /* ----------------------------------------------------------------- cards */

  function chips(stack, limit) {
    if (!stack || !stack.length) return '';
    var shown = limit ? stack.slice(0, limit) : stack;
    var rest = limit && stack.length > limit ? stack.length - limit : 0;
    return '<ul class="wk-chips">' +
      shown.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
      (rest ? '<li class="wk-chips__more">+' + rest + '</li>' : '') +
      '</ul>';
  }

  function card(project, index) {
    if (project.status === 'wip') {
      return el(
        '<article class="wk-card wk-card--wip" aria-disabled="true">' +
          '<div class="wk-card__text">' +
            '<div class="wk-card__meta"><span class="wk-num">' + pad(index) + '</span>' +
              '<span class="wk-card__status">In progress</span></div>' +
            '<h4 class="wk-card__title">' + esc(project.title) + '</h4>' +
            chips(project.stack, 4) +
          '</div>' +
        '</article>');
    }

    var node = el(
      '<article class="wk-card' + (project.featured ? ' wk-card--featured' : '') +
        '" tabindex="0" role="button" data-project="' + esc(project.id) + '"' +
        ' aria-label="' + esc(project.title) + ' — open case study">' +
        media(project, project.featured
          ? { ratio: '21 / 9', sizes: '(max-width: 760px) 92vw, 880px' }
          : {}) +
        '<div class="wk-card__text">' +
          '<div class="wk-card__meta">' +
            '<span class="wk-num">' + pad(index) + '</span>' +
            (project.year ? '<span class="wk-card__year">' + esc(project.year) + '</span>' : '') +
          '</div>' +
          '<h4 class="wk-card__title">' + esc(project.title) + '</h4>' +
          '<p class="wk-card__summary">' + inline(project.summary || '') + '</p>' +
          chips(project.stack, 4) +
        '</div>' +
      '</article>');

    node.addEventListener('click', function () { openProject(project.id); });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProject(project.id); }
    });
    return node;
  }

  /* ------------------------------------------------------------- detail UI */

  function block(b) {
    switch (b.type) {
      case 'h':
        return '<h3 class="wk-body__h">' + esc(b.text) + '</h3>';

      case 'p':
        return '<p>' + inline(b.text) + '</p>';

      case 'ul':
        return '<ul class="wk-body__list">' +
          (b.items || []).map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') +
          '</ul>';

      case 'quote':
        return '<blockquote class="wk-quote"><p>' + inline(b.text) + '</p>' +
          (b.cite ? '<cite>' + esc(b.cite) + '</cite>' : '') + '</blockquote>';

      case 'code':
        return '<figure class="wk-code">' +
          (b.lang ? '<figcaption>' + esc(b.lang) + '</figcaption>' : '') +
          '<pre><code>' + esc(b.code) + '</code></pre></figure>';

      case 'video': {
        // A Short is vertical: its default thumbnail is a 4:3 crop, so use the
        // original-aspect-ratio poster and hold the frame to a narrower column.
        var portrait = isPortrait(b.ratio);
        var cls = 'wk-video' + (portrait ? ' wk-video--portrait' : '') + (b.wide ? ' wk-wide' : '');
        var style = ' style="--ratio:' + esc(b.ratio || '16 / 9') + '"';
        var cap = b.caption ? '<figcaption>' + inline(b.caption) + '</figcaption>' : '';

        // A local file. Short silent captures loop on their own; anything with
        // sound, or a viewer who asked for less motion, gets a poster to click.
        if (b.src) {
          var loop = b.loop !== false;
          var auto = loop && !prefersReducedMotion();
          return '<figure class="' + cls + '"' + style + '>' +
            '<video class="wk-video__file"' +
              (b.poster ? ' poster="' + esc(b.poster) + '"' : '') +
              ' controls playsinline preload="metadata"' +
              (loop ? ' loop muted' : '') +
              (auto ? ' autoplay' : '') + '>' +
              '<source src="' + esc(b.src) + '" type="video/mp4">' +
            '</video>' + cap +
          '</figure>';
        }

        var poster = portrait ? 'oardefault' : 'hqdefault';
        return '<figure class="' + cls + '" data-yt="' + esc(b.id) + '"' + style + '>' +
          '<button class="wk-video__frame" type="button" aria-label="Play video">' +
            '<img src="https://i.ytimg.com/vi/' + esc(b.id) + '/' + poster + '.jpg" alt="" loading="lazy">' +
            '<span class="wk-video__play" aria-hidden="true"></span>' +
          '</button>' + cap +
          '</figure>';
      }

      case 'image':
        // A portrait image at the full text measure swamps the column, so it
        // gets held to a narrower width.
        return '<figure class="wk-figure' + (isPortrait(b.ratio) ? ' wk-figure--portrait' : '') +
          (b.wide ? ' wk-wide' : '') + '">' +
          media({ id: 'fig', title: b.alt || '', cover: b }, { ratio: b.ratio || '16 / 9', large: true }) +
          (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') +
          '</figure>';

      case 'steps':
        return '<ol class="wk-steps">' + (b.items || []).map(step).join('') + '</ol>';

      case 'entries':
        return '<div class="wk-entries">' + (b.items || []).map(entry).join('') + '</div>';

      default:
        return '';
    }
  }

  function step(it, i) {
    return '<li class="wk-step">' +
      '<span class="wk-step__n">' + pad(i + 1) + '</span>' +
      '<div class="wk-step__body">' +
        // inline, not esc: step titles routinely name a symbol in `backticks`
        (it.title ? '<h4 class="wk-step__title">' + inline(it.title) + '</h4>' : '') +
        (it.text ? '<p>' + inline(it.text) + '</p>' : '') +
        (it.code ? block({ type: 'code', lang: it.lang, code: it.code }) : '') +
        (it.after ? '<p>' + inline(it.after) + '</p>' : '') +
      '</div>' +
    '</li>';
  }

  function entry(it) {
    var links = (it.links || []).filter(function (l) { return l.href && l.href !== '#'; });
    return '<article class="wk-entry">' +
      media({ id: it.title, title: it.title, cover: it.image }, { ratio: '16 / 10', large: true }) +
      '<div class="wk-entry__text">' +
        (it.date ? '<span class="wk-entry__date">' + esc(it.date) + '</span>' : '') +
        '<h4>' + esc(it.title) + '</h4>' +
        (it.event ? '<p class="wk-entry__event">' + esc(it.event) + '</p>' : '') +
        (it.blurb ? '<p class="wk-entry__blurb">' + inline(it.blurb) + '</p>' : '') +
        chips(it.tags) +
        (links.length
          ? '<div class="wk-entry__links">' + links.map(function (l) {
              return '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
            }).join('') + '</div>'
          : '') +
      '</div>' +
    '</article>';
  }

  function rail(project) {
    var rows = [];
    if (project.role) rows.push(['Role', esc(project.role)]);
    if (project.org) rows.push(['Context', esc(project.org)]);
    if (project.year) rows.push(['Year', esc(project.year)]);
    if (project.stack && project.stack.length) {
      rows.push(['Stack', '<span class="wk-rail__stack">' +
        project.stack.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</span>']);
    }
    var links = (project.links || []).filter(function (l) { return l.href && l.href !== '#'; });

    return '<aside class="wk-rail"><dl>' +
      rows.map(function (r) {
        return '<div class="wk-rail__row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
      }).join('') +
      '</dl>' +
      (links.length
        ? '<div class="wk-rail__links">' + links.map(function (l) {
            return '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) +
                   '<span aria-hidden="true">&#8599;</span></a>';
          }).join('') + '</div>'
        : '') +
      '</aside>';
  }

  function post(p, i, projectId) {
    return '<article class="wk-post" id="post-' + esc(projectId) + '-' + esc(p.id) + '">' +
      '<header class="wk-post__head">' +
        '<span class="wk-num">' + pad(i + 1) + '</span>' +
        '<h3 class="wk-post__title">' + esc(p.title) + '</h3>' +
        (p.dek ? '<p class="wk-post__dek">' + inline(p.dek) + '</p>' : '') +
      '</header>' +
      '<div class="wk-body">' + (p.body || []).map(block).join('') + '</div>' +
    '</article>';
  }

  function toc(posts, projectId) {
    return '<nav class="wk-toc" aria-label="Contents">' +
      '<span class="wk-toc__label">In this case study</span>' +
      '<ol>' + posts.map(function (p, i) {
        return '<li><button type="button" data-goto="post-' + esc(projectId) + '-' + esc(p.id) + '">' +
          '<span class="wk-num">' + pad(i + 1) + '</span>' + esc(p.title) + '</button></li>';
      }).join('') + '</ol></nav>';
  }

  var detailCache = {};

  function buildDetail(project) {
    if (detailCache[project.id]) return detailCache[project.id];

    var cat = DATA.categories.filter(function (c) { return c.id === project.category; })[0];
    var posts = project.posts || [];
    var node = el(
      '<div class="wk-detail" id="detail-' + esc(project.id) + '" role="dialog" aria-modal="true"' +
        ' aria-label="' + esc(project.title) + '">' +
        '<button class="wk-detail__close" type="button" aria-label="Close case study"></button>' +
        '<div class="wk-detail__inner">' +
          '<header class="wk-detail__head">' +
            '<div class="wk-eyebrow">' +
              '<span>' + esc(cat ? cat.label : '') + '</span>' +
              (project.year ? '<span class="wk-eyebrow__sep"></span><span>' + esc(project.year) + '</span>' : '') +
            '</div>' +
            '<h2>' + esc(project.title) + '</h2>' +
            (project.summary ? '<p class="wk-detail__lede">' + inline(project.summary) + '</p>' : '') +
          '</header>' +
          (project.cover ? '<div class="wk-hero">' +
            media(project, { ratio: '21 / 9', large: true }) + '</div>' : '') +
          '<div class="wk-detail__cols">' +
            rail(project) +
            '<div class="wk-detail__main">' +
              ((project.body || []).length
                ? '<div class="wk-body">' + project.body.map(block).join('') + '</div>' : '') +
              (posts.length ? toc(posts, project.id) : '') +
              posts.map(function (p, i) { return post(p, i, project.id); }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>');

    node.querySelector('.wk-detail__close').addEventListener('click', closeProject);

    node.querySelectorAll('.wk-toc button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = node.querySelector('#' + btn.getAttribute('data-goto'));
        if (target) node.scrollTo({ top: target.offsetTop - 40, behavior: 'smooth' });
      });
    });

    // Click-to-load video: nothing is requested from YouTube until play.
    node.querySelectorAll('.wk-video[data-yt]').forEach(function (fig) {
      fig.querySelector('.wk-video__frame').addEventListener('click', function () {
        var id = fig.getAttribute('data-yt');
        var frame = el('<iframe class="wk-video__embed" src="https://www.youtube-nocookie.com/embed/' +
          encodeURIComponent(id) + '?autoplay=1&rel=0" title="Video" frameborder="0" allowfullscreen ' +
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"></iframe>');
        fig.replaceChild(frame, fig.querySelector('.wk-video__frame'));
      });
    });

    document.querySelector('.project-detail-container').appendChild(node);
    detailCache[project.id] = node;
    return node;
  }

  /* ------------------------------------------------------------- open/close */

  function find(id) {
    return DATA.projects.filter(function (p) { return p.id === id; })[0];
  }

  var openId = null;

  function openProject(id) {
    var project = find(id);
    if (!project || project.status === 'wip' || isHidden(project)) return;
    if (isLocked(project.category)) return;   // locked sections stay sealed
    closeProject(true);
    var node = buildDetail(project);
    node.scrollTop = 0;
    // Flush layout so the transition runs from its start state. A rAF would
    // do the same, but doesn't fire while the tab is throttled.
    void node.offsetHeight;
    node.classList.add('active');
    document.body.style.overflow = 'hidden';
    openId = id;
    if (history.replaceState) history.replaceState(null, '', '#work/' + id);
  }

  function closeProject(silent) {
    Object.keys(detailCache).forEach(function (k) { detailCache[k].classList.remove('active'); });
    document.body.style.overflow = '';
    openId = null;
    if (!silent && history.replaceState) history.replaceState(null, '', '#work');
  }

  /* -------------------------------------------------------------- the grid */

  function render() {
    var mount = document.getElementById('workMount');
    if (!mount) return;

    var live = DATA.projects.filter(function (p) { return !isHidden(p); });
    var frag = document.createDocumentFragment();

    // Locked sections sort to the bottom so the open work leads the page.
    // Remove `locked` from the category and it returns to its authored spot.
    var ordered = DATA.categories.filter(function (c) { return !c.hidden; }).map(function (c, i) { return { cat: c, i: i }; })
      .sort(function (a, b) {
        return (a.cat.locked ? 1 : 0) - (b.cat.locked ? 1 : 0) || a.i - b.i;
      })
      .map(function (x) { return x.cat; });

    // Filter bar
    var counts = {};
    DATA.categories.forEach(function (c) {
      counts[c.id] = live.filter(function (p) { return p.category === c.id; }).length;
    });
    var openCount = live.filter(function (p) { return !isLocked(p.category); }).length;

    var filters = el('<nav class="wk-filters" aria-label="Filter projects by discipline"></nav>');
    var all = el('<button type="button" class="wk-filter is-active" data-filter="all">All' +
      '<span class="wk-filter__n">' + openCount + '</span></button>');
    filters.appendChild(all);
    ordered.forEach(function (c) {
      filters.appendChild(el('<button type="button" class="wk-filter' +
        (c.locked ? ' wk-filter--locked' : '') + '" data-filter="' + esc(c.id) + '">' +
        esc(c.label) + '<span class="wk-filter__n">' +
        (c.locked ? lockGlyph() : counts[c.id]) + '</span></button>'));
    });
    frag.appendChild(filters);

    // Sections
    var n = 0;
    ordered.forEach(function (cat, ci) {
      var items = live.filter(function (p) { return p.category === cat.id; });
      if (!items.length) return;

      if (cat.locked) {
        frag.appendChild(el(
          '<section class="wk-section wk-section--locked" data-category="' + esc(cat.id) + '">' +
            '<header class="wk-section__head">' +
              '<span class="wk-num wk-section__num">' + lockGlyph() + '</span>' +
              '<h3 class="wk-section__title">' + esc(cat.label) + '</h3>' +
              '<span class="wk-section__rule"></span>' +
              '<span class="wk-section__count">In progress</span>' +
            '</header>' +
            '<p class="wk-locked">' +
              esc(cat.lockedNote ||
                  'This section is being reworked and isn’t part of the current preview.') +
            '</p>' +
          '</section>'));
        return;
      }

      var section = el(
        '<section class="wk-section" data-category="' + esc(cat.id) + '">' +
          '<header class="wk-section__head">' +
            '<span class="wk-num wk-section__num">' + pad(ci + 1) + '</span>' +
            '<h3 class="wk-section__title">' + esc(cat.label) + '</h3>' +
            '<span class="wk-section__rule"></span>' +
            '<span class="wk-section__count">' + items.length +
              (items.length === 1 ? ' project' : ' projects') + '</span>' +
          '</header>' +
          (cat.blurb ? '<p class="wk-section__blurb">' + esc(cat.blurb) + '</p>' : '') +
          '<div class="wk-lead"></div>' +
          '<div class="wk-grid"></div>' +
        '</section>');

      // Featured projects sit above the grid rather than spanning it: a card
      // spanning `1 / -1` stops auto-fit collapsing the leftover track, which
      // leaves a hole at the end of the row.
      var lead = section.querySelector('.wk-lead');
      var grid = section.querySelector('.wk-grid');
      items.forEach(function (p) {
        (p.featured ? lead : grid).appendChild(card(p, ++n));
      });
      if (!lead.children.length) lead.remove();
      if (!grid.children.length) grid.remove();
      frag.appendChild(section);
    });

    mount.appendChild(frag);

    // Filtering
    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('.wk-filter');
      if (!btn) return;
      var want = btn.getAttribute('data-filter');
      filters.querySelectorAll('.wk-filter').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      mount.querySelectorAll('.wk-section').forEach(function (s) {
        s.hidden = want !== 'all' && s.getAttribute('data-category') !== want;
      });
    });
  }

  /* ------------------------------------------------------------------ boot */

  document.addEventListener('DOMContentLoaded', render);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openId) { e.stopPropagation(); closeProject(); }
  }, true);

  window.addEventListener('load', function () {
    var m = /^#work(?:\/(.+))?$/.exec(location.hash || '');
    if (!m) return;
    if (window.Portfolio) window.Portfolio.showWork();
    if (m[1]) setTimeout(function () { openProject(m[1]); }, 400);
  });

  window.WorkUI = { open: openProject, close: closeProject, isOpen: function () { return !!openId; } };
})();
