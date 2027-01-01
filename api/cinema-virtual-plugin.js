/**
 * DarkFlix Cinema Virtual Plugin (Auto-Protector)
 * Garante que a Sala de Cinema Virtual sempre carregue o catalogo completo
 * da DarkFlix (55+ titulos + busca dinamica), mesmo se cinema-virtual.js
 * for atualizado/sobrescrito por outro build.
 */
(function () {
  'use strict';
  if (window.__darkflixCinemaPlugin) return;
  window.__darkflixCinemaPlugin = true;

  var CATALOG_URL = 'https://darkflix3.github.io/darkflix/api/catalogo.json';
  var CINEMA_BASE = 'https://darkflix3.github.io/darkflix/cinema.html';
  var TMDB_KEY = '1084015975402c8b0a0b81e807d2f7c8';

  var catalogItems = [];
  var searchItems = null;
  var searchTimer = null;
  var currentItem = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function mapTmdb(r) {
    var tipo = r.media_type === 'tv' ? 'tv' : 'movie';
    var ano = (r.release_date || r.first_air_date || '').slice(0, 4);
    var urlLimpa = CINEMA_BASE + '?id=' + r.id + '&type=' + tipo + (tipo === 'tv' ? '&s=1&e=1' : '') + '&hud=0';
    return {
      id: r.id,
      type: tipo,
      title: r.title || r.name || 'Sem título',
      original_title: r.original_title || r.original_name || '',
      year: ano,
      rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
      poster: r.poster_path ? 'https://image.tmdb.org/t/p/w500' + r.poster_path : '',
      cinema_url_clean: urlLimpa
    };
  }

  function loadCatalog(cb) {
    if (catalogItems.length) { cb(); return; }
    fetch(CATALOG_URL + '?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && Array.isArray(d.items) && d.items.length) {
          catalogItems = d.items;
        }
        cb();
      })
      .catch(function () {
        fetch('https://api.themoviedb.org/3/trending/all/week?api_key=' + TMDB_KEY + '&language=pt-BR')
          .then(function (r) { return r.json(); })
          .then(function (d) {
            catalogItems = (d.results || []).filter(function (x) { return x.media_type !== 'person' && x.poster_path; }).map(mapTmdb);
            cb();
          })
          .catch(cb);
      });
  }

  function renderGrid(root) {
    var grade = root.querySelector('.cv-grade');
    var rodape = root.querySelector('.cv-rodape');
    var buscaEl = root.querySelector('.cv-busca');
    if (!grade) return;

    var q = buscaEl ? buscaEl.value.trim().toLowerCase() : '';
    var list = searchItems !== null ? searchItems : catalogItems.filter(function (it) {
      return !q || String(it.title || '').toLowerCase().indexOf(q) >= 0 ||
        String(it.original_title || '').toLowerCase().indexOf(q) >= 0;
    });

    if (!list.length) {
      grade.innerHTML = '<div class="cv-vazio">Nenhum título encontrado. Tente outro nome.</div>';
    } else {
      grade.innerHTML = list.map(function (item) {
        return '<button type="button" class="cv-card" data-df-id="' + esc(item.id) + '" data-df-type="' + esc(item.type || 'movie') + '">' +
          (item.poster ? '<img src="' + esc(item.poster) + '" alt="Cartaz de ' + esc(item.title) + '" loading="lazy">' : '') +
          '<span class="cv-info"><b>' + esc(item.title) + '</b>' +
          '<small>' + esc(item.year || '') + (item.rating != null ? ' · ⭐ ' + esc(item.rating) : '') + '</small>' +
          '<span class="cv-assistir">▶ Assistir</span></span></button>';
      }).join('');
    }
    if (rodape) {
      rodape.textContent = 'Catálogo: DarkFlix API · ' + list.length + ' título(s).';
    }
  }

  function openDarkFlixSession(root, item) {
    if (!item) return;
    currentItem = item;
    root.hidden = true;

    // Pausa telão de trailers para não tocar dois áudios juntos
    var pausar = document.querySelector('[data-telao="pausar-tocar"]');
    if (pausar && pausar.textContent.indexOf('Pausar') >= 0) pausar.click();
    var minimizar = document.querySelector('[data-telao="fechar"]');
    var telao = document.getElementById('telao-cinema');
    if (minimizar && telao && !telao.hidden) minimizar.click();

    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    var video = document.getElementById('sessao-cinema-video');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !iframe) return;

    var nomeEl = sessao.querySelector('.cv-nome');
    if (nomeEl) nomeEl.textContent = 'Passando agora: ' + item.title + (item.year ? ' (' + item.year + ')' : '');

    if (video) {
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      video.hidden = true;
    }
    var telaJogo = document.getElementById('cinema-virtual-jogo');
    if (telaJogo) telaJogo.hidden = true;

    sessao.hidden = false;
    if (reabrir) reabrir.hidden = true;
    iframe.hidden = false;
    iframe.src = item.cinema_url_clean || (CINEMA_BASE + '?id=' + encodeURIComponent(item.id) + '&type=' + encodeURIComponent(item.type || 'movie') + '&hud=0');
  }

  function attachPlugin(root) {
    if (!root || root.dataset.dfBound) return;
    root.dataset.dfBound = '1';

    var busca = root.querySelector('.cv-busca');
    if (busca) {
      busca.placeholder = 'Buscar filme ou série pelo título…';
      busca.addEventListener('input', function () {
        var termo = busca.value.trim();
        if (!termo) {
          searchItems = null;
          renderGrid(root);
          return;
        }
        renderGrid(root);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          if (termo.length < 2) return;
          fetch('https://api.themoviedb.org/3/search/multi?api_key=' + TMDB_KEY + '&language=pt-BR&query=' + encodeURIComponent(termo))
            .then(function (r) { return r.json(); })
            .then(function (d) {
              searchItems = (d.results || []).filter(function (x) { return x.media_type !== 'person'; }).slice(0, 18).map(mapTmdb);
              renderGrid(root);
            })
            .catch(function () {});
        }, 320);
      });
    }

    root.addEventListener('click', function (ev) {
      var card = ev.target.closest ? ev.target.closest('[data-df-id]') : null;
      if (!card) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      var pool = (searchItems || []).concat(catalogItems);
      var item = pool.find(function (i) { return String(i.id) === card.dataset.dfId; });
      openDarkFlixSession(root, item);
    }, true);

    loadCatalog(function () { renderGrid(root); });

    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!root.hidden) {
          loadCatalog(function () { renderGrid(root); });
        }
      }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function scan() {
    var root = document.getElementById('cinema-virtual');
    if (root) attachPlugin(root);
  }

  scan();
  setInterval(scan, 1000);
})();
