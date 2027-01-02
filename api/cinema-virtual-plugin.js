/**
 * DarkFlix Cinema Virtual Plugin (Auto-Protector + Sincronia Telao 3D)
 * - Garante catalogo completo da DarkFlix (55+ titulos + busca dinamica)
 * - Espelha o proprio iframe da sessao dentro da cine_screen (telao 3D do jogo)
 *   quando minimizado no Cinema Aurora, sem recarregar o video.
 */
(function () {
  'use strict';
  if (window.__darkflixCinemaPlugin) return;
  window.__darkflixCinemaPlugin = true;
  // Desativa o telão antigo de trailers do YouTube para não conflitar com a Sala de Cinema
  window.__trailersCinemaAurora = true;

  var CATALOG_URL = 'https://darkflix3.github.io/darkflix/api/catalogo.json';
  var CINEMA_BASE = 'https://darkflix3.github.io/darkflix/cinema.html';
  var TMDB_KEY = '1084015975402c8b0a0b81e807d2f7c8';
  var SUPA_URL = 'https://xrnasaatjalabztqsgpx.supabase.co';
  var SUPA_KEY = 'sb_publishable_evCBh1_V5maHrXXGxfGbBQ_UbYByfe2';
  var ROOM_STATE_PUBLIC = SUPA_URL + '/storage/v1/object/public/equipe/cinema-sessao-ativa.json';
  var ROOM_STATE_WRITE = SUPA_URL + '/storage/v1/object/equipe/cinema-sessao-ativa.json';

  var STARTER_ITEMS = [
    { id: 1003596, type: 'movie', title: 'Vingadores: Doutor Destino', year: '2026', rating: 6.5, poster: 'https://image.tmdb.org/t/p/w500/aSzeVbyyU65420A1646YfHcf6Zt.jpg', cinema_url_clean: CINEMA_BASE + '?id=1003596&type=movie&hud=0' },
    { id: 157336, type: 'movie', title: 'Interestelar', year: '2014', rating: 8.5, poster: 'https://image.tmdb.org/t/p/w500/tR1XVa5bxgdh2bRw2u0DzrgkO2l.jpg', cinema_url_clean: CINEMA_BASE + '?id=157336&type=movie&hud=0' },
    { id: 533535, type: 'movie', title: 'Deadpool & Wolverine', year: '2024', rating: 7.6, poster: 'https://image.tmdb.org/t/p/w500/cJFqqiDYprqExaXatu4AaoMzDG2.jpg', cinema_url_clean: CINEMA_BASE + '?id=533535&type=movie&hud=0' },
    { id: 299534, type: 'movie', title: 'Vingadores: Ultimato', year: '2019', rating: 8.2, poster: 'https://image.tmdb.org/t/p/w500/q6725aR8Zs4IwGMXzZT8aC8lh41.jpg', cinema_url_clean: CINEMA_BASE + '?id=299534&type=movie&hud=0' },
    { id: 634649, type: 'movie', title: 'Homem-Aranha: Sem Volta Para Casa', year: '2021', rating: 7.9, poster: 'https://image.tmdb.org/t/p/w500/fVzXp3NwovUlLe7fvoRynCmBPNc.jpg', cinema_url_clean: CINEMA_BASE + '?id=634649&type=movie&hud=0' },
    { id: 76600, type: 'movie', title: 'Avatar: O Caminho da Água', year: '2022', rating: 7.6, poster: 'https://image.tmdb.org/t/p/w500/hm6nONQOgVpKmRK5YUX9EqfJ0NH.jpg', cinema_url_clean: CINEMA_BASE + '?id=76600&type=movie&hud=0' },
    { id: 414906, type: 'movie', title: 'Batman', year: '2022', rating: 7.7, poster: 'https://image.tmdb.org/t/p/w500/wd7b4Nv9QBHDTIjc2m7sr0IUMoh.jpg', cinema_url_clean: CINEMA_BASE + '?id=414906&type=movie&hud=0' },
    { id: 1396, type: 'tv', title: 'Breaking Bad', year: '2008', rating: 9.0, poster: 'https://image.tmdb.org/t/p/w500/hGwm9Cj3CdbJIqQWNExQqiYmCd4.jpg', cinema_url_clean: CINEMA_BASE + '?id=1396&type=tv&s=1&e=1&hud=0' },
    { id: 66732, type: 'tv', title: 'Stranger Things', year: '2016', rating: 8.5, poster: 'https://image.tmdb.org/t/p/w500/twfKp60THrcOIep9sjHODOOfO8d.jpg', cinema_url_clean: CINEMA_BASE + '?id=66732&type=tv&s=1&e=1&hud=0' },
    { id: 1022789, type: 'movie', title: 'Divertida Mente 2', year: '2024', rating: 7.6, poster: 'https://image.tmdb.org/t/p/w500/9h2KgGXSmWigNTn3kQdEFFngj9i.jpg', cinema_url_clean: CINEMA_BASE + '?id=1022789&type=movie&hud=0' },
    { id: 519182, type: 'movie', title: 'Meu Malvado Favorito 4', year: '2024', rating: 7.1, poster: 'https://image.tmdb.org/t/p/w500/4yz6s9v7K9H0u5r6O7w2zJ8e6lG.jpg', cinema_url_clean: CINEMA_BASE + '?id=519182&type=movie&hud=0' },
    { id: 155, type: 'movie', title: 'Batman: O Cavaleiro das Trevas', year: '2008', rating: 8.5, poster: 'https://image.tmdb.org/t/p/w500/iGZX91hBCs966d8j7gC0jG8aO0G.jpg', cinema_url_clean: CINEMA_BASE + '?id=155&type=movie&hud=0' }
  ];

  var catalogItems = STARTER_ITEMS.slice();
  var fullCatalogLoaded = false;
  var loadingCatalog = false;
  var searchItems = null;
  var searchTimer = null;
  var dfSessionActive = false;
  var dfMinimized = false;
  var currentItem = null;
  var rafId = null;
  var lastRenderSig = '';
  var currentSessionId = '';
  var isHostSession = false;
  var dismissedSessionId = '';
  var lastRoomPoll = 0;
  var localStream = null;
  var webrtcActive = false;
  var activeBroadcastId = '';
  var myBroadcastId = '';
  var hostSignalTimer = null;
  var viewerSignalTimer = null;
  var hostPcs = {};
  var answeredViewers = {};
  var viewerPc = null;
  var myViewerId = 'v_' + Math.random().toString(36).slice(2, 9);

  var OFFERS_URL_WRITE = SUPA_URL + '/storage/v1/object/equipe/cinema-webrtc-offers.json';
  var OFFERS_URL_READ = SUPA_URL + '/storage/v1/object/public/equipe/cinema-webrtc-offers.json';
  var ANSWERS_URL_WRITE = SUPA_URL + '/storage/v1/object/equipe/cinema-webrtc-answers.json';
  var ANSWERS_URL_READ = SUPA_URL + '/storage/v1/object/public/equipe/cinema-webrtc-answers.json';
  var RTC_CFG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  };

  function buildCleanUrl(item) {
    var tipo = (item && item.type === 'tv') ? 'tv' : 'movie';
    var base = item.cinema_url_clean || (CINEMA_BASE + '?id=' + encodeURIComponent(item.id) + '&type=' + tipo + (tipo === 'tv' ? '&s=1&e=1' : '') + '&hud=0');
    if (tipo === 'movie' && base.indexOf('servidor=') < 0) {
      base += (base.indexOf('?') >= 0 ? '&' : '?') + 'servidor=watchplay';
    }
    return base;
  }

  function supaWriteJson(url, obj, cb) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.setRequestHeader('apikey', SUPA_KEY);
      xhr.setRequestHeader('Authorization', 'Bearer ' + SUPA_KEY);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('cache-control', '0');
      xhr.setRequestHeader('x-upsert', 'true');
      xhr.onload = function () { if (cb) cb(xhr.status); };
      xhr.onerror = function () { if (cb) cb(0); };
      xhr.send(JSON.stringify(obj));
    } catch (e) { if (cb) cb(0); }
  }

  function waitIceComplete(pc, cb) {
    if (pc.iceGatheringState === 'complete') { cb(); return; }
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      pc.removeEventListener('icegatheringstatechange', onChange);
      cb();
    }
    function onChange() {
      if (pc.iceGatheringState === 'complete') finish();
    }
    pc.addEventListener('icegatheringstatechange', onChange);
    setTimeout(finish, 1800);
  }

  function stopWebRtc() {
    webrtcActive = false;
    activeBroadcastId = '';
    myBroadcastId = '';
    if (hostSignalTimer) { clearInterval(hostSignalTimer); hostSignalTimer = null; }
    if (viewerSignalTimer) { clearInterval(viewerSignalTimer); viewerSignalTimer = null; }
    Object.keys(hostPcs).forEach(function (k) {
      try { hostPcs[k].close(); } catch (e) {}
    });
    hostPcs = {};
    answeredViewers = {};
    if (viewerPc) { try { viewerPc.close(); } catch (e) {} viewerPc = null; }
    if (localStream) {
      try { localStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      localStream = null;
    }
    var v = document.getElementById('sessao-cinema-video');
    if (v) {
      try { v.pause(); v.srcObject = null; } catch (e) {}
      v.hidden = true;
    }
    var b = document.getElementById('df-live-cast-btn');
    if (b) b.textContent = '📡 Transmitir ao vivo';
  }

  function answerViewerOffer(broadcastId, viewerId, offerSdp) {
    if (!localStream || answeredViewers[viewerId]) return;
    answeredViewers[viewerId] = true;
    try {
      var pc = new RTCPeerConnection(RTC_CFG);
      hostPcs[viewerId] = pc;
      localStream.getTracks().forEach(function (track) {
        pc.addTrack(track, localStream);
      });
      pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: offerSdp }))
        .then(function () { return pc.createAnswer(); })
        .then(function (ans) { return pc.setLocalDescription(ans); })
        .then(function () {
          waitIceComplete(pc, function () {
            httpGetJson(ANSWERS_URL_READ + '?t=' + Date.now(), function (cur) {
              var map = (cur && cur.broadcastId === broadcastId && cur.answers) ? cur.answers : {};
              map[viewerId] = { sdp: pc.localDescription.sdp, ts: Date.now() };
              supaWriteJson(ANSWERS_URL_WRITE, { broadcastId: broadcastId, answers: map });
            }, function () {
              var map = {};
              map[viewerId] = { sdp: pc.localDescription.sdp, ts: Date.now() };
              supaWriteJson(ANSWERS_URL_WRITE, { broadcastId: broadcastId, answers: map });
            });
          });
        })
        .catch(function () { delete answeredViewers[viewerId]; });
    } catch (e) { delete answeredViewers[viewerId]; }
  }

  function startHostBroadcast() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') return;
    if (localStream) {
      stopWebRtc();
      if (isHostSession && currentSessionId && currentItem) {
        publishRoomSession({
          active: true,
          sessionId: currentSessionId,
          startedAt: Date.now(),
          item: {
            id: currentItem.id,
            type: currentItem.type || 'movie',
            title: currentItem.title,
            year: currentItem.year || '',
            cinema_url_clean: buildCleanUrl(currentItem)
          }
        });
      }
      return;
    }
    navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 24 },
      audio: true,
      selfBrowserSurface: 'exclude',
      preferCurrentTab: false,
      surfaceSwitching: 'include'
    }).then(function (stream) {
      if (viewerPc) { try { viewerPc.close(); } catch (e) {} viewerPc = null; }
      if (viewerSignalTimer) { clearInterval(viewerSignalTimer); viewerSignalTimer = null; }
      activeBroadcastId = '';
      localStream = stream;
      webrtcActive = true;
      isHostSession = true;
      if (!currentSessionId) {
        currentSessionId = 'df_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      }
      var broadcastId = 'bc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      myBroadcastId = broadcastId;
      var btn = document.getElementById('df-live-cast-btn');
      if (btn) btn.textContent = '🔴 Parar transmissão';
      var sessaoEl = document.getElementById('sessao-cinema');
      var nomeEl = sessaoEl ? sessaoEl.querySelector('.cv-nome') : null;
      if (nomeEl && currentItem) {
        nomeEl.textContent = '🔴 Ao vivo (transmitindo): ' + currentItem.title + (currentItem.year ? ' (' + currentItem.year + ')' : '');
      }
      var vt = stream.getVideoTracks()[0];
      if (vt) vt.onended = function () { stopWebRtc(); };

      // Limpa ofertas/respostas antigas e publica a transmissão ao vivo
      supaWriteJson(OFFERS_URL_WRITE, { broadcastId: broadcastId, offers: {} });
      supaWriteJson(ANSWERS_URL_WRITE, { broadcastId: broadcastId, answers: {} });

      if (currentItem) {
        publishRoomSession({
          active: true,
          sessionId: currentSessionId,
          startedAt: Date.now(),
          webrtcPeerId: broadcastId,
          item: {
            id: currentItem.id,
            type: currentItem.type || 'movie',
            title: currentItem.title,
            year: currentItem.year || '',
            cinema_url_clean: buildCleanUrl(currentItem)
          }
        });
      }

      hostSignalTimer = setInterval(function () {
        if (!localStream || !webrtcActive) return;
        httpGetJson(OFFERS_URL_READ + '?t=' + Date.now(), function (data) {
          if (!data || data.broadcastId !== broadcastId || !data.offers) return;
          Object.keys(data.offers).forEach(function (vid) {
            if (!answeredViewers[vid] && data.offers[vid] && data.offers[vid].sdp) {
              answerViewerOffer(broadcastId, vid, data.offers[vid].sdp);
            }
          });
        });
      }, 1200);
    }).catch(function () {});
  }

  function connectAsWebRtcViewer(broadcastId) {
    if (!broadcastId || broadcastId.indexOf('bc_') !== 0 || activeBroadcastId === broadcastId || broadcastId === myBroadcastId || localStream || isHostSession) return;
    activeBroadcastId = broadcastId;
    if (viewerSignalTimer) { clearInterval(viewerSignalTimer); viewerSignalTimer = null; }
    if (viewerPc) { try { viewerPc.close(); } catch (e) {} viewerPc = null; }

    try {
      var pc = new RTCPeerConnection(RTC_CFG);
      viewerPc = pc;
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });

      var remoteStream = new MediaStream();
      var videoAttached = false;
      pc.ontrack = function (ev) {
        if (ev.track) {
          remoteStream.addTrack(ev.track);
        }
        if (ev.track && ev.track.kind === 'video') {
          videoAttached = true;
        }
        var sessao = document.getElementById('sessao-cinema');
        var ifr = document.getElementById('sessao-cinema-player');
        var v = document.getElementById('sessao-cinema-video');
        if (!sessao || !v) return;
        if (videoAttached && ifr) {
          ifr.src = 'about:blank';
          ifr.hidden = true;
          ifr.style.display = 'none';
        }
        v.hidden = false;
        v.style.display = 'block';
        v.autoplay = true;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        if (v.srcObject !== remoteStream) {
          v.srcObject = remoteStream;
        }
        v.muted = false;
        v.onloadedmetadata = function () {
          v.play().catch(function () { v.muted = true; v.play().catch(function () {}); });
        };
        v.play().catch(function () { v.muted = true; v.play().catch(function () {}); });
      };

      pc.createOffer()
        .then(function (offer) { return pc.setLocalDescription(offer); })
        .then(function () {
          waitIceComplete(pc, function () {
            httpGetJson(OFFERS_URL_READ + '?t=' + Date.now(), function (cur) {
              var map = (cur && cur.broadcastId === broadcastId && cur.offers) ? cur.offers : {};
              map[myViewerId] = { sdp: pc.localDescription.sdp, ts: Date.now() };
              supaWriteJson(OFFERS_URL_WRITE, { broadcastId: broadcastId, offers: map });
            }, function () {
              var map = {};
              map[myViewerId] = { sdp: pc.localDescription.sdp, ts: Date.now() };
              supaWriteJson(OFFERS_URL_WRITE, { broadcastId: broadcastId, offers: map });
            });

            viewerSignalTimer = setInterval(function () {
              if (!viewerPc || activeBroadcastId !== broadcastId) {
                clearInterval(viewerSignalTimer);
                return;
              }
              httpGetJson(ANSWERS_URL_READ + '?t=' + Date.now(), function (data) {
                if (!data || data.broadcastId !== broadcastId || !data.answers || !data.answers[myViewerId]) return;
                clearInterval(viewerSignalTimer);
                viewerSignalTimer = null;
                pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: data.answers[myViewerId].sdp }))
                  .catch(function () {});
              });
            }, 1200);
          });
        })
        .catch(function () {});
    } catch (e) {}
  }

  // CSS para transformar #sessao-cinema no telao isometrico do jogo sem recarregar o iframe
  var style = document.createElement('style');
  style.textContent =
    '#sessao-cinema.df-no-telao{' +
    'left:0 !important;top:0 !important;right:auto !important;bottom:auto !important;' +
    'width:192px !important;height:136px !important;z-index:55 !important;' +
    'transform-origin:0 0 !important;pointer-events:none !important;' +
    'overflow:hidden !important;background:#000 !important}' +
    '#sessao-cinema.df-no-telao .cv-barra{display:none !important}' +
    '#sessao-cinema.df-no-telao #sessao-cinema-player,' +
    '#sessao-cinema.df-no-telao #sessao-cinema-video{' +
    'flex:none !important;width:480px !important;height:340px !important;' +
    'transform:scale(0.4) !important;transform-origin:0 0 !important;' +
    'border:0 !important;display:block !important;object-fit:contain !important;background:#000 !important}' +
    '#sessao-cinema.df-telao-oculto{opacity:0 !important;pointer-events:none !important;transform:translate(-9999px,-9999px) !important}';
  (document.head || document.documentElement).appendChild(style);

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

  function httpGetJson(url, ok, fail) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.timeout = 12000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) {
          try { ok(JSON.parse(xhr.responseText)); } catch (e) { if (fail) fail(e); }
        } else if (fail) { fail(new Error('HTTP ' + xhr.status)); }
      };
      xhr.onerror = function () { if (fail) fail(new Error('XHR error')); };
      xhr.ontimeout = function () { if (fail) fail(new Error('XHR timeout')); };
      xhr.send();
    } catch (e) { if (fail) fail(e); }
  }

  function loadCatalog(cb) {
    if (fullCatalogLoaded) { cb(false); return; }
    if (loadingCatalog) return;
    loadingCatalog = true;
    httpGetJson(CATALOG_URL + '?t=' + Date.now(), function (d) {
      loadingCatalog = false;
      if (d && Array.isArray(d.items) && d.items.length) {
        catalogItems = d.items;
        fullCatalogLoaded = true;
      }
      cb(true);
    }, function () {
      httpGetJson('https://api.themoviedb.org/3/trending/all/week?api_key=' + TMDB_KEY + '&language=pt-BR', function (d) {
        loadingCatalog = false;
        var res = (d.results || []).filter(function (x) { return x.media_type !== 'person' && x.poster_path; }).map(mapTmdb);
        if (res.length) {
          catalogItems = res;
          fullCatalogLoaded = true;
        }
        cb(true);
      }, function () {
        loadingCatalog = false;
        cb(false);
      });
    });
  }

  function getDfGrade(root) {
    var dfGrade = root.querySelector('.df-grade');
    var origGrade = root.querySelector('.cv-grade:not(.df-grade)');
    if (origGrade) origGrade.style.display = 'none';
    if (!dfGrade) {
      dfGrade = document.createElement('div');
      dfGrade.className = 'cv-grade df-grade';
      if (origGrade && origGrade.parentNode) {
        origGrade.parentNode.insertBefore(dfGrade, origGrade.nextSibling);
      } else {
        var painel = root.querySelector('.cv-painel') || root;
        painel.appendChild(dfGrade);
      }
    }
    return dfGrade;
  }

  function renderGrid(root, force) {
    var grade = getDfGrade(root);
    var rodape = root.querySelector('.cv-rodape');
    var buscaEl = root.querySelector('.cv-busca');
    if (!grade) return;

    var q = buscaEl ? buscaEl.value.trim().toLowerCase() : '';
    var list = searchItems !== null ? searchItems : catalogItems.filter(function (it) {
      return !q || String(it.title || '').toLowerCase().indexOf(q) >= 0 ||
        String(it.original_title || '').toLowerCase().indexOf(q) >= 0;
    });

    var sig = (fullCatalogLoaded ? 'F:' : 'S:') + q + ':' + list.map(function (i) { return i.id; }).join(',');
    var alreadyHasDf = !!grade.querySelector('[data-df-id]');
    if (!force && alreadyHasDf && sig === lastRenderSig) return;
    if (alreadyHasDf && sig === lastRenderSig) return;
    lastRenderSig = sig;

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

  function getRoomName() {
    var t = document.querySelector('#titulo strong');
    return t ? t.textContent.trim() : '';
  }

  function suppressTrailers() {
    var sessao = document.getElementById('sessao-cinema');
    var sp = document.getElementById('sessao-cinema-player');
    if (sessao && sp && sp.parentElement !== sessao) {
      sessao.appendChild(sp);
    }
    ['telao-cinema', 'telao-abrir', 'telao-jogo'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.hidden = true;
      el.style.display = 'none';
      var ifr = el.querySelector && el.querySelector('iframe:not(#sessao-cinema-player)');
      if (ifr && ifr.src && ifr.src !== 'about:blank') ifr.src = 'about:blank';
    });
  }

  function syncVirtualApiState() {
    var cv = window.__cinemaVirtual;
    if (!cv || cv.__dfWrapped || typeof cv.estado !== 'function') return;
    var origEstado = cv.estado;
    var origSair = cv.sair;
    var origMinimizar = cv.minimizar;
    cv.estado = function () {
      var st = origEstado.call(cv) || {};
      if (dfSessionActive) {
        st.sessaoAberta = true;
        st.sessaoMinimizada = dfMinimized;
        st.atual = currentItem ? { id: currentItem.id, title: currentItem.title } : st.atual;
        st.fonte = 'DarkFlix API';
      }
      return st;
    };
    if (typeof origSair === 'function') {
      cv.sair = function () {
        if (dfSessionActive) closeDarkFlixSession();
        return origSair.apply(cv, arguments);
      };
    }
    if (typeof origMinimizar === 'function') {
      cv.minimizar = function () {
        if (dfSessionActive) { minimizeToGameScreen(); return; }
        return origMinimizar.apply(cv, arguments);
      };
    }
    cv.__dfWrapped = true;
  }

  function updateGameScreenPosition() {
    rafId = null;
    var sessao = document.getElementById('sessao-cinema');
    if (!dfSessionActive || !dfMinimized || !sessao) return;

    rafId = requestAnimationFrame(updateGameScreenPosition);
    suppressTrailers();

    var sala = getRoomName();
    if (sala !== 'Cinema Aurora' && sala !== 'Bilheteria do Cinema') {
      closeDarkFlixSession();
      return;
    }

    var motor = window.motor;
    var movel = motor && motor.sala && motor.sala.dados &&
      motor.sala.dados.moveis.find(function (m) {
        return m.classe && m.classe.split('*')[0] === 'cine_screen';
      });

    if (sala !== 'Cinema Aurora' || !motor || !movel || !motor.paraTela || !motor.canvas) {
      sessao.classList.add('df-telao-oculto');
      return;
    }

    var espelho = movel.dir === 2;
    var origemMundo = [(movel.x - movel.y) * 32, (movel.x + movel.y) * 16 - (movel.z || 0) * 32];
    var canto = espelho ? [-160, -74] : [-32, -170];
    var zoom = motor.camera.zoom;
    var tela = motor.paraTela(origemMundo[0] + canto[0], origemMundo[1] + canto[1]);
    var ret = motor.canvas.getBoundingClientRect();
    var x = ret.left + tela[0];
    var y = ret.top + tela[1];
    var inclinacao = (espelho ? -0.5 : 0.5) * zoom;

    sessao.classList.remove('df-telao-oculto');
    sessao.style.transform = 'matrix(' + zoom + ',' + inclinacao + ',0,' + zoom + ',' + x + ',' + y + ')';
  }

  function startScreenSync() {
    if (!rafId) rafId = requestAnimationFrame(updateGameScreenPosition);
  }

  function stopScreenSync() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function minimizeToGameScreen() {
    var sessao = document.getElementById('sessao-cinema');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !dfSessionActive) return;
    dfMinimized = true;
    sessao.hidden = false;
    sessao.classList.add('df-no-telao');
    if (reabrir) {
      reabrir.hidden = false;
      reabrir.textContent = '🎬 Abrir sessão' + (currentItem ? ': ' + currentItem.title : '');
    }
    startScreenSync();
  }

  function restoreFullscreenSession() {
    var sessao = document.getElementById('sessao-cinema');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !dfSessionActive) return;
    dfMinimized = false;
    stopScreenSync();
    sessao.classList.remove('df-no-telao', 'df-telao-oculto');
    sessao.style.transform = '';
    sessao.hidden = false;
    if (reabrir) reabrir.hidden = true;
  }

  function publishRoomSession(payload) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', ROOM_STATE_WRITE, true);
      xhr.setRequestHeader('apikey', SUPA_KEY);
      xhr.setRequestHeader('Authorization', 'Bearer ' + SUPA_KEY);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('cache-control', '0');
      xhr.setRequestHeader('x-upsert', 'true');
      xhr.send(JSON.stringify(payload));
    } catch (e) {}
  }

  function joinSharedSession(data) {
    if (!data || !data.active || !data.item || !data.sessionId) return;
    if (data.sessionId === dismissedSessionId || data.sessionId === currentSessionId) return;
    // Ignorar sessões muito antigas (> 4h)
    if (data.startedAt && (Date.now() - data.startedAt) > 4 * 3600 * 1000) return;

    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    if (!sessao || !iframe) {
      if (window.__cinemaVirtual && typeof window.__cinemaVirtual.abrirCatalogo === 'function') {
        window.__cinemaVirtual.abrirCatalogo();
        var c = document.getElementById('cinema-virtual');
        if (c) c.hidden = true;
      }
      sessao = document.getElementById('sessao-cinema');
      iframe = document.getElementById('sessao-cinema-player');
      if (!sessao || !iframe) return;
    }

    var item = data.item;
    var elapsed = data.startedAt ? Math.max(0, Math.floor((Date.now() - data.startedAt) / 1000)) : 0;
    var baseUrl = buildCleanUrl(item);
    var joinUrl = elapsed > 3 ? (baseUrl + (baseUrl.indexOf('?') >= 0 ? '&' : '?') + 't=' + elapsed) : baseUrl;

    currentItem = item;
    currentSessionId = data.sessionId;
    isHostSession = false;
    dfSessionActive = true;

    suppressTrailers();
    if (iframe.parentElement !== sessao) sessao.appendChild(iframe);
    var video = document.getElementById('sessao-cinema-video');
    if (video) {
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      video.hidden = true;
    }
    var telaJogo = document.getElementById('cinema-virtual-jogo');
    if (telaJogo) telaJogo.hidden = true;

    var nomeEl = sessao.querySelector('.cv-nome');
    if (nomeEl) {
      nomeEl.textContent = (data.webrtcPeerId ? '📡 Ao vivo: ' : 'Passando agora: ') + item.title + (item.year ? ' (' + item.year + ')' : '');
    }

    // Mantém o player normal visível como garantia até a stream WebRTC chegar de fato no ontrack
    iframe.hidden = false;
    iframe.style.display = 'block';
    iframe.src = joinUrl;

    // Entra direto no telão 3D do Cinema Aurora (e libera botão para abrir em tela cheia)
    sessao.hidden = false;
    sessao.style.display = 'flex';
    minimizeToGameScreen();
    if (data.webrtcPeerId && data.webrtcPeerId.indexOf('bc_') === 0) {
      connectAsWebRtcViewer(data.webrtcPeerId);
    }
  }

  function pollRoomSession() {
    var sala = getRoomName();
    if (sala !== 'Cinema Aurora' && sala !== 'Bilheteria do Cinema') return;
    var now = Date.now();
    if (now - lastRoomPoll < 2000) return;
    lastRoomPoll = now;

    httpGetJson(ROOM_STATE_PUBLIC + '?t=' + now, function (data) {
      if (!data) return;
      if (!data.active) {
        if (dfSessionActive && !isHostSession && currentSessionId) {
          closeDarkFlixSession();
        }
        return;
      }
      if (data.sessionId && data.sessionId !== currentSessionId && !localStream && !isHostSession) {
        joinSharedSession(data);
      } else if (data.webrtcPeerId && !isHostSession && !localStream && data.webrtcPeerId !== myBroadcastId && data.webrtcPeerId !== activeBroadcastId) {
        connectAsWebRtcViewer(data.webrtcPeerId);
      }
    });
  }

  function closeDarkFlixSession() {
    stopWebRtc();
    if (isHostSession && currentSessionId) {
      publishRoomSession({ active: false, sessionId: currentSessionId, endedAt: Date.now() });
    } else if (currentSessionId) {
      dismissedSessionId = currentSessionId;
    }
    dfSessionActive = false;
    dfMinimized = false;
    currentItem = null;
    currentSessionId = '';
    isHostSession = false;
    stopScreenSync();
    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (iframe) iframe.src = 'about:blank';
    if (sessao) {
      sessao.classList.remove('df-no-telao', 'df-telao-oculto');
      sessao.style.transform = '';
      sessao.hidden = true;
    }
    if (reabrir) reabrir.hidden = true;
  }

  function openDarkFlixSession(root, item) {
    if (!item) return;
    currentItem = item;
    currentSessionId = 'df_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    isHostSession = true;
    dismissedSessionId = '';
    dfSessionActive = true;
    dfMinimized = false;
    stopScreenSync();
    if (root) root.hidden = true;

    var cleanUrl = buildCleanUrl(item);
    publishRoomSession({
      active: true,
      sessionId: currentSessionId,
      startedAt: Date.now(),
      item: {
        id: item.id,
        type: item.type || 'movie',
        title: item.title,
        year: item.year || '',
        cinema_url_clean: cleanUrl
      }
    });

    // Pausa e oculta o telão de trailers para não tocar dois áudios nem aparecer por cima
    suppressTrailers();

    var sessao = document.getElementById('sessao-cinema');
    var iframe = document.getElementById('sessao-cinema-player');
    var video = document.getElementById('sessao-cinema-video');
    var reabrir = document.getElementById('sessao-cinema-abrir');
    if (!sessao || !iframe) return;

    sessao.classList.remove('df-no-telao', 'df-telao-oculto');
    sessao.style.transform = '';
    if (iframe.parentElement !== sessao) {
      sessao.appendChild(iframe);
    }

    var nomeEl = sessao.querySelector('.cv-nome');
    if (nomeEl) nomeEl.textContent = 'Passando agora: ' + item.title + (item.year ? ' (' + item.year + ')' : '');

    if (video) {
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      video.hidden = true;
    }
    var telaJogo = document.getElementById('cinema-virtual-jogo');
    if (telaJogo) telaJogo.hidden = true;

    sessao.hidden = false;
    sessao.style.display = 'flex';
    if (reabrir) reabrir.hidden = true;
    iframe.hidden = false;
    iframe.style.display = 'block';
    iframe.src = buildCleanUrl(item);

    // Adiciona botão para alternar servidor do player caso o play não inicie
    var barra = sessao.querySelector('.cv-barra');
    if (barra && !document.getElementById('df-switch-player-btn')) {
      var swBtn = document.createElement('button');
      swBtn.id = 'df-switch-player-btn';
      swBtn.type = 'button';
      swBtn.textContent = '🔄 Player';
      swBtn.title = 'Trocar servidor do player se o vídeo não iniciar';
      swBtn.addEventListener('click', function () {
        if (!currentItem) return;
        var curSrc = iframe.src || buildCleanUrl(currentItem);
        var nextSrv = curSrc.indexOf('servidor=watchplay') >= 0
          ? 'myembed'
          : (curSrc.indexOf('servidor=myembed') >= 0 ? '2embed' : 'watchplay');
        var cleanNext = curSrc.replace(/([?&])servidor=[^&]*/i, '');
        cleanNext += (cleanNext.indexOf('?') >= 0 ? '&' : '?') + 'servidor=' + nextSrv;
        iframe.src = cleanNext;
        swBtn.textContent = '🔄 ' + nextSrv;
      });
      var refSw = barra.querySelector('[data-cv="minimizar"]') || barra.lastElementChild;
      barra.insertBefore(swBtn, refSw);
    }

    // Adiciona botão de transmissão ao vivo apenas em PC/navegadores com getDisplayMedia
    if (barra && navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function' && !document.getElementById('df-live-cast-btn')) {
      var castBtn = document.createElement('button');
      castBtn.id = 'df-live-cast-btn';
      castBtn.type = 'button';
      castBtn.textContent = '📡 Transmitir ao vivo';
      castBtn.title = 'Transmitir sua aba com áudio para todos na sala (sem propaganda)';
      castBtn.addEventListener('click', startHostBroadcast);
      var refBtn = barra.querySelector('[data-cv="minimizar"]') || barra.lastElementChild;
      barra.insertBefore(castBtn, refBtn);
    }
  }

  function bindDocumentControls() {
    if (document.__dfDocControlsBound) return;
    document.__dfDocControlsBound = true;
    document.addEventListener('click', function (ev) {
      var t = ev.target;

      // Interceptar clique em QUALQUER card de filme (#cinema-virtual) antes do cinema-virtual.js antigo
      var card = t && t.closest ? t.closest('#cinema-virtual [data-df-id], #cinema-virtual [data-cv-filme]') : null;
      if (card) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        var cid = card.dataset.dfId || card.dataset.cvFilme;
        var ctitle = (card.querySelector('b') && card.querySelector('b').textContent) || 'Filme';
        var pool = (searchItems || []).concat(catalogItems);
        var item = pool.find(function (i) { return String(i.id) === String(cid); }) || {
          id: cid,
          type: card.dataset.dfType || 'movie',
          title: ctitle,
          year: '',
          cinema_url_clean: CINEMA_BASE + '?id=' + encodeURIComponent(cid) + '&type=' + encodeURIComponent(card.dataset.dfType || 'movie') + '&hud=0'
        };
        openDarkFlixSession(document.getElementById('cinema-virtual'), item);
        return;
      }

      if (!dfSessionActive) return;
      var reabrir = t && t.closest ? t.closest('#sessao-cinema-abrir') : null;
      if (reabrir) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        restoreFullscreenSession();
        return;
      }
      var b = t && t.closest ? t.closest('#sessao-cinema [data-cv]') : null;
      if (!b) return;
      if (b.dataset.cv === 'minimizar') {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        minimizeToGameScreen();
      } else if (b.dataset.cv === 'sair') {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        closeDarkFlixSession();
      } else if (b.dataset.cv === 'trocar') {
        dfMinimized = false;
        stopScreenSync();
        var sessao = document.getElementById('sessao-cinema');
        if (sessao) {
          sessao.classList.remove('df-no-telao', 'df-telao-oculto');
          sessao.style.transform = '';
        }
      }
    }, true);
  }
  bindDocumentControls();

  function bindSessionControls() {
    bindDocumentControls();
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
          httpGetJson('https://api.themoviedb.org/3/search/multi?api_key=' + TMDB_KEY + '&language=pt-BR&query=' + encodeURIComponent(termo), function (d) {
            searchItems = (d.results || []).filter(function (x) { return x.media_type !== 'person'; }).slice(0, 18).map(mapTmdb);
            renderGrid(root, true);
          });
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

    renderGrid(root, true);
    loadCatalog(function (changed) { if (changed) renderGrid(root, true); });

    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!root.hidden) {
          renderGrid(root, false);
          loadCatalog(function (changed) { if (changed) renderGrid(root, true); });
        }
      }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function ensureCatalogButton() {
    var sala = getRoomName();
    var dentro = sala === 'Cinema Aurora' || sala === 'Bilheteria do Cinema';
    var cat = document.getElementById('cinema-virtual');
    var catAberto = !!(cat && !cat.hidden);
    var btn = document.getElementById('cinema-virtual-abrir');
    if (!btn) {
      if (!dentro || !document.body) return;
      btn = document.createElement('button');
      btn.id = 'cinema-virtual-abrir';
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:95;font-family:system-ui,sans-serif;font-weight:900;font-size:13px;cursor:pointer;color:#fff7e0;background:#571f2e;border:2px solid #ffe9a8;border-radius:999px;padding:9px 16px;box-shadow:0 8px 24px rgba(0,0,0,.55);';
      btn.addEventListener('click', function () {
        if (window.__cinemaVirtual && typeof window.__cinemaVirtual.abrirCatalogo === 'function') {
          window.__cinemaVirtual.abrirCatalogo();
        } else if (cat) {
          cat.hidden = false;
        }
        var r = document.getElementById('cinema-virtual');
        if (r) attachPlugin(r);
      });
      document.body.appendChild(btn);
    }
    btn.textContent = '🍿 Escolher Filme';
    btn.hidden = !dentro || dfSessionActive || catAberto;
    btn.style.display = btn.hidden ? 'none' : '';
  }

  function scan() {
    suppressTrailers();
    ensureCatalogButton();
    pollRoomSession();
    if (dfSessionActive) {
      var s = document.getElementById('sessao-cinema');
      var ifr = document.getElementById('sessao-cinema-player');
      var vid = document.getElementById('sessao-cinema-video');
      if (s) {
        s.hidden = false;
        s.style.display = 'flex';
      }
      if (vid && vid.srcObject) {
        vid.hidden = false;
        vid.style.display = 'block';
        if (ifr) { ifr.hidden = true; ifr.style.display = 'none'; }
      } else if (ifr) {
        ifr.hidden = false;
        ifr.style.display = 'block';
      }
    }
    var root = document.getElementById('cinema-virtual');
    if (root) attachPlugin(root);
    bindSessionControls();
    syncVirtualApiState();
  }

  scan();
  setInterval(scan, 1000);
})();
