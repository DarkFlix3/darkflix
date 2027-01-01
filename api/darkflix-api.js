/**
 * DarkFlix Game Cinema API SDK v1.0
 * Uso em jogos Web, CEF/FiveM, Electron, WebView, etc.
 */
(function (global) {
  const BASE_ORIGIN = 'https://darkflix3.github.io/darkflix';
  const TMDB_KEY = '1084015975402c8b0a0b81e807d2f7c8';

  function buildCinemaUrl({ id, filme, type = 'movie', season = 1, episode = 1, servidor = 'myembed', hud = 1, t = 0 } = {}) {
    const params = new URLSearchParams();
    if (id) params.set('id', String(id));
    else if (filme) params.set('filme', String(filme));
    if (type) params.set('type', type === 'tv' ? 'tv' : 'movie');
    if (type === 'tv') {
      params.set('s', String(season || 1));
      params.set('e', String(episode || 1));
    }
    if (servidor) params.set('servidor', servidor);
    if (hud === 0 || hud === false) params.set('hud', '0');
    if (t > 0) params.set('t', String(t));
    return `${BASE_ORIGIN}/cinema.html?${params.toString()}`;
  }

  function formatItem(raw, fallbackType = 'movie') {
    const type = (raw.media_type || fallbackType) === 'tv' ? 'tv' : 'movie';
    const id = raw.id;
    const year = (raw.release_date || raw.first_air_date || '').slice(0, 4);
    const servers = type === 'tv'
      ? {
          myembed: `https://myembed.shop/serie/${id}/1/1?autoplay=1`,
          twoembed: `https://www.2embed.cc/embedtv/${id}&s=1&e=1`
        }
      : {
          myembed: `https://myembed.shop/filme/${id}?autoplay=1`,
          watchplay: `https://v2.watchplay.shop/movie/${id}`,
          twoembed: `https://www.2embed.cc/embed/${id}`
        };

    return {
      id,
      type,
      title: raw.title || raw.name || '',
      original_title: raw.original_title || raw.original_name || '',
      year,
      overview: raw.overview || '',
      rating: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : null,
      poster: raw.poster_path ? `https://image.tmdb.org/t/p/w500${raw.poster_path}` : null,
      backdrop: raw.backdrop_path ? `https://image.tmdb.org/t/p/original${raw.backdrop_path}` : null,
      cinema_url: buildCinemaUrl({ id, type }),
      cinema_url_clean: buildCinemaUrl({ id, type, hud: 0 }),
      servers
    };
  }

  async function buscar(query, { type = 'multi', limit = 10 } = {}) {
    const endpoint = type === 'movie' ? 'search/movie' : (type === 'tv' ? 'search/tv' : 'search/multi');
    const url = `https://api.themoviedb.org/3/${endpoint}?api_key=${TMDB_KEY}&language=pt-BR&query=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Erro TMDB: ${res.status}`);
    const data = await res.json();
    return (data.results || [])
      .filter(r => r.media_type !== 'person')
      .slice(0, limit)
      .map(r => formatItem(r, type === 'tv' ? 'tv' : 'movie'));
  }

  async function catalogo() {
    const res = await fetch(`${BASE_ORIGIN}/api/catalogo.json`);
    if (!res.ok) throw new Error(`Erro catálogo: ${res.status}`);
    return res.json();
  }

  global.DarkFlixAPI = {
    BASE_ORIGIN,
    buscar,
    catalogo,
    sessaoCinema: buildCinemaUrl
  };
})(typeof window !== 'undefined' ? window : globalThis);
