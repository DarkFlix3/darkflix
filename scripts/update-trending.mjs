/**
 * Atualização diária automática dos destaques de streaming da DarkFlix (GitHub Actions).
 * Consulta o TMDB (Trending do dia/semana + lançamentos recentes no Brasil por streaming)
 * e atualiza o bloco CURATED_STREAMING_HITS em app.js sem depender do PC do usuário ligado.
 */
import fs from 'node:fs';
import path from 'node:path';

const APP_PATH = path.resolve(process.cwd(), 'app.js');
const TMDB_KEY = process.env.TMDB_API_KEY || '1084015975402c8b0a0b81e807d2f7c8';

const PROVIDERS = {
  netflix: [8],
  hbomax: [1899, 384],
  disney: [337],
  prime: [119],
  globoplay: [307],
};

const NON_LATIN_RE = /[\u0900-\u097F\u0600-\u06FF\u0400-\u04FF\u0590-\u05FF\u3000-\u9FFF\uAC00-\uD7AF]/;

async function tmdb(endpoint, params = {}) {
  const qs = new URLSearchParams({
    api_key: TMDB_KEY,
    language: 'pt-BR',
    ...params,
  });
  const res = await fetch(`https://api.themoviedb.org/3${endpoint}?${qs.toString()}`);
  if (!res.ok) throw new Error(`TMDB ${endpoint} -> ${res.status}`);
  return res.json();
}

function isClean(item) {
  if (!item || !item.id) return false;
  if (!item.poster_path || !item.backdrop_path) return false;
  const title = item.title || item.name || '';
  if (!title || NON_LATIN_RE.test(title)) return false;
  return true;
}

async function getTrendingWithProviders() {
  const [tvDay, tvWeek, movDay, movWeek] = await Promise.all([
    tmdb('/trending/tv/day').catch(() => ({ results: [] })),
    tmdb('/trending/tv/week').catch(() => ({ results: [] })),
    tmdb('/trending/movie/day').catch(() => ({ results: [] })),
    tmdb('/trending/movie/week').catch(() => ({ results: [] })),
  ]);

  const seen = new Set();
  const pool = [];
  for (const [type, list] of [
    ['tv', tvDay.results || []],
    ['movie', movDay.results || []],
    ['tv', tvWeek.results || []],
    ['movie', movWeek.results || []],
  ]) {
    for (const item of list) {
      if (!isClean(item)) continue;
      const key = `${type}_${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pool.push({ type, item });
    }
  }

  // Busca os provedores BR em lotes de 10 para classificar cada hit em seu streaming
  const enriched = [];
  for (let i = 0; i < Math.min(pool.length, 60); i += 10) {
    const batch = pool.slice(i, i + 10);
    const results = await Promise.all(
      batch.map(async ({ type, item }) => {
        try {
          const wp = await tmdb(`/${type}/${item.id}/watch/providers`);
          const br = wp?.results?.BR || {};
          const flatrate = [...(br.flatrate || []), ...(br.free || []), ...(br.ads || [])];
          const providerIds = new Set(flatrate.map((p) => Number(p.provider_id)));
          return { type, item, providerIds };
        } catch {
          return { type, item, providerIds: new Set() };
        }
      }),
    );
    enriched.push(...results);
  }
  return enriched;
}

async function buildProviderList(name, providerIds, trendingPool) {
  const today = new Date().toISOString().slice(0, 10);
  const recent18m = new Date(Date.now() - 540 * 86400e3).toISOString().slice(0, 10);
  const recent45d = new Date(Date.now() - 45 * 86400e3).toISOString().slice(0, 10);
  const providerQuery = providerIds.join('|');

  const [tvNew, movNew, tvRecentAir] = await Promise.all([
    tmdb('/discover/tv', {
      with_watch_providers: providerQuery,
      watch_region: 'BR',
      'first_air_date.gte': recent18m,
      'first_air_date.lte': today,
      without_genres: '10763,10767',
      sort_by: 'popularity.desc',
    }).catch(() => ({ results: [] })),
    tmdb('/discover/movie', {
      with_watch_providers: providerQuery,
      watch_region: 'BR',
      'primary_release_date.gte': recent18m,
      'primary_release_date.lte': today,
      sort_by: 'popularity.desc',
    }).catch(() => ({ results: [] })),
    tmdb('/discover/tv', {
      with_watch_providers: providerQuery,
      watch_region: 'BR',
      'first_air_date.gte': recent45d,
      'first_air_date.lte': today,
      without_genres: '10763,10767',
      sort_by: 'popularity.desc',
    }).catch(() => ({ results: [] })),
  ]);

  const seen = new Set();
  const list = [];

  const pushItem = (type, item) => {
    if (!isClean(item)) return;
    const key = `${type}_${item.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push({
      type,
      id: Number(item.id),
      title: String(item.title || item.name || '').replace(/\r?\n/g, ' ').trim(),
    });
  };

  // 1. Títulos em Alta Hoje/Semana no TMDB que estão neste streaming no Brasil
  for (const entry of trendingPool) {
    if (providerIds.some((pid) => entry.providerIds.has(pid))) {
      pushItem(entry.type, entry.item);
    }
  }

  // 2. Estreias novas dos últimos 45 dias neste streaming
  for (const item of (tvRecentAir.results || []).slice(0, 6)) {
    pushItem('tv', item);
  }

  // 3. Mistura dos filmes e séries mais populares recentes (últimos 18 meses) neste streaming
  const mixedRecent = [
    ...(tvNew.results || []).map((x) => ({ type: 'tv', item: x })),
    ...(movNew.results || []).map((x) => ({ type: 'movie', item: x })),
  ].sort((a, b) => (Number(b.item.popularity) || 0) - (Number(a.item.popularity) || 0));

  for (const entry of mixedRecent) {
    if (list.length >= 18) break;
    pushItem(entry.type, entry.item);
  }

  console.log(`[${name}] ${list.length} títulos selecionados`);
  return list.slice(0, 18);
}

function formatBlock(data) {
  const lines = ['      const CURATED_STREAMING_HITS = {'];
  const entries = Object.entries(data);
  entries.forEach(([key, items], idx) => {
    lines.push(`        ${key}: [`);
    items.forEach((it, itemIdx) => {
      const comma = itemIdx < items.length - 1 ? ',' : '';
      const safeTitle = it.title.replace(/\*\//g, '');
      lines.push(`          { type: '${it.type}', id: ${it.id} }${comma} // ${safeTitle}`);
    });
    lines.push(`        ]${idx < entries.length - 1 ? ',' : ''}`);
  });
  lines.push('      };');
  return lines.join('\n');
}

async function main() {
  const content = fs.readFileSync(APP_PATH, 'utf8');
  const startMarker = '// <AUTO_STREAMING_HITS_START>';
  const endMarker = '// <AUTO_STREAMING_HITS_END>';
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('Marcadores AUTO_STREAMING_HITS não encontrados em app.js');
  }

  const trendingPool = await getTrendingWithProviders();
  const nextData = {};
  for (const [name, ids] of Object.entries(PROVIDERS)) {
    nextData[name] = await buildProviderList(name, ids, trendingPool);
  }

  const newBlock = `${startMarker}\n${formatBlock(nextData)}\n      `;
  const updated = content.slice(0, startIdx) + newBlock + content.slice(endIdx);

  if (updated === content) {
    console.log('Nenhuma alteração necessária.');
    return;
  }

  fs.writeFileSync(APP_PATH, updated, 'utf8');
  console.log('app.js atualizado com sucesso!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
