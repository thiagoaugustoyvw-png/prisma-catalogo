'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 7000);
const HOST = process.env.HOST || '0.0.0.0';
const ID_PREFIX = 'prismaia:';
const TV_PREFIX = 'prismatv:';
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

const GENRES = [
  ['acao', 'Ação', 'Action', '▶'],
  ['ficcao-cientifica', 'Ficção Científica', 'Sci-Fi', '▲'],
  ['comedia', 'Comédia', 'Comedy', '☀'],
  ['drama', 'Drama', 'Drama', '◆'],
  ['terror', 'Terror', 'Horror', '●'],
  ['animacao', 'Animação', 'Animation', '♪'],
  ['familia', 'Família', 'Family', '■'],
  ['romance', 'Romance', 'Romance', '♥'],
  ['crime', 'Crime', 'Crime', '○'],
  ['aventura', 'Aventura', 'Adventure', '△'],
  ['fantasia', 'Fantasia', 'Fantasy', '☆'],
  ['suspense', 'Suspense', 'Thriller', '◇'],
  ['documentario', 'Documentário', 'Documentary', '⬤'],
  ['misterio', 'Mistério', 'Mystery', '?'],
  ['guerra', 'Guerra', 'War', '×'],
  ['faroeste', 'Faroeste', 'Western', '★'],
];

const GENRE_PT = Object.fromEntries(GENRES.map(([, pt, en]) => [en, pt]));
Object.assign(GENRE_PT, {
  Biography: 'Biografia',
  History: 'História',
  Sport: 'Esporte',
  'Reality-TV': 'Reality',
  'Talk-Show': 'Talk Show',
  'Game-Show': 'Game Show',
});

function catalogDef(type, id, name) {
  return {
    type,
    id,
    name,
    extra: [
      { name: 'search', isRequired: false },
      { name: 'skip', isRequired: false },
    ],
  };
}

function genreCatalogs(type) {
  return GENRES.map(([slug, pt, , icon]) => catalogDef(
    type,
    `prisma-${type}-${slug}`,
    `${icon} ${pt}`,
  ));
}


const STREAMINGS = [
  ['netflix', 'Netflix', 'nfx', '🔴'],
  ['amazon', 'Amazon', 'prv', '🟠'],
  ['disney', 'Disney+', 'dnp', '🔵'],
  ['max', 'Max', 'mxx', '🟣'],
  ['globoplay', 'Globoplay', 'gop', '🌐'],
  ['paramount', 'Paramount+', 'pmp', '⭐'],
  ['apple', 'Apple TV+', 'atp', '🍎'],
  ['claro', 'Claro tv+', 'clv', '🟥'],
];

function streamingCatalogs() {
  return STREAMINGS.flatMap(([slug, name, , icon]) => [
    catalogDef('movie', `prisma-movie-streaming-${slug}`, `[${name[0]}] Filmes ${name}`),
    catalogDef('series', `prisma-series-streaming-${slug}`, `[${name[0]}] Séries ${name}`),
  ]);
}

// A ordem abaixo é a ordem das fileiras no Stremio.
const CATALOGS = [
  catalogDef('movie', 'prisma-movie-lancamentos', '▶ Filmes Lançamentos'),
  catalogDef('series', 'prisma-series-lancamentos', '■ Séries Lançamentos'),
  catalogDef('tv', 'prisma-canais-abertos', '● TV Ao Vivo'),
  catalogDef('movie', 'prisma-movie-populares', '★ Filmes Populares'),
  catalogDef('series', 'prisma-series-populares', '★ Séries Populares'),
  ...genreCatalogs('movie'),
  ...genreCatalogs('series'),
  ...streamingCatalogs(),
  catalogDef('movie', 'prisma-classicos-livres', '⬤ Filmes Clássicos'),
  catalogDef('movie', 'prisma-animacoes-livres', '♪ Filmes Animações'),
];

const CHANNELS = [
  {
    id: 'globo',
    name: 'TV Globo',
    service: 'Globoplay',
    description: 'Sinal ao vivo oficial da TV Globo no Globoplay, conforme a região. Pode pedir conta gratuita.',
    url: 'https://globoplay.globo.com/',
    genres: ['TV aberta', 'Ao vivo'],
  },
  {
    id: 'sbt',
    name: 'SBT',
    service: '+SBT',
    description: 'SBT ao vivo no serviço oficial +SBT, gratuito com cadastro.',
    url: 'https://mais.sbt.com.br/',
    m3u: 'https://dai.google.com/linear/hls/event/Gmgmn9icSMOL6TAePageWQ/master.m3u8',
    genres: ['TV aberta', 'Ao vivo'],
  },
  {
    id: 'record',
    name: 'Record',
    service: 'RecordPlus',
    description: 'Record ao vivo no RecordPlus, no plano gratuito com cadastro.',
    url: 'https://recordplus.com/',
    genres: ['TV aberta', 'Ao vivo'],
  },
  {
    id: 'band',
    name: 'Band',
    service: 'Bandplay',
    description: 'Band ao vivo no Bandplay, serviço oficial da emissora.',
    url: 'https://www.band.com.br/ao-vivo',
    m3u: 'https://evpp.mm.uol.com.br/geob_band/band/playlist.m3u8',
    genres: ['TV aberta', 'Ao vivo'],
  },
  {
    id: 'redetv',
    name: 'RedeTV!',
    service: 'RedeTV! oficial',
    description: 'Programação da RedeTV! no site oficial da emissora.',
    url: 'https://www.redetv.com.br/',
    m3u: 'https://evpp.mm.uol.com.br/redetv1/redetv1/playlist.m3u8',
    genres: ['TV aberta', 'Ao vivo'],
  },
  {
    id: 'tv-cultura',
    name: 'TV Cultura',
    service: 'Cultura Play',
    description: 'TV Cultura ao vivo e acervo cultural no serviço oficial da emissora.',
    url: 'https://cultura.uol.com.br/aovivo/',
    m3u: 'https://player-tvcultura.stream.uol.com.br/live/tvcultura.m3u8',
    genres: ['TV pública', 'Cultura', 'Infantil'],
  },
  {
    id: 'tv-brasil',
    name: 'TV Brasil',
    service: 'TV Brasil Play / EBC',
    description: 'Canal público da EBC, com conteúdo educativo, cultural, jornalístico e infantil.',
    url: 'https://tvbrasil.ebc.com.br/',
    m3u: 'https://tvbrasil-stream.ebc.com.br/index.m3u8',
    genres: ['TV pública', 'Educação', 'Infantil'],
  },
  {
    id: 'canal-gov',
    name: 'Canal Gov',
    service: 'EBC',
    description: 'Canal oficial do governo federal, produzido pela Empresa Brasil de Comunicação.',
    url: 'https://canalgov.ebc.com.br/',
    m3u: 'https://canalgov-stream.ebc.com.br/index.m3u8',
    genres: ['TV pública', 'Jornalismo'],
  },
  {
    id: 'canal-educacao',
    name: 'Canal Educação',
    service: 'EBC / MEC',
    description: 'Canal público de educação do MEC, operado pela EBC.',
    url: 'https://canaleducacao.ebc.com.br/',
    m3u: 'https://canaleducacao-stream.ebc.com.br/index.m3u8',
    genres: ['TV pública', 'Educação', 'Infantil'],
  },
  {
    id: 'tv-camara',
    name: 'TV Câmara',
    service: 'Câmara dos Deputados',
    description: 'Transmissões oficiais da Câmara dos Deputados.',
    url: 'https://www.camara.leg.br/tv/',
    m3u: 'https://stream3.camara.gov.br/tv1/manifest.m3u8',
    genres: ['TV pública', 'Legislativo'],
  },
  {
    id: 'sbt-news',
    name: 'SBT News',
    service: 'SBT News',
    description: 'Canal de jornalismo do SBT, ao vivo.',
    url: 'https://sbtnews.sbt.com.br/',
    m3u: 'https://dai.google.com/linear/hls/event/1XSOdtQ0SH2G8OEmEfGgjQ/master.m3u8',
    genres: ['Jornalismo', 'Ao vivo'],
  },
];


function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'public, max-age=300',
  });
  res.end(body);
}

function sendHtml(res, html) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-cache',
  });
  res.end(html);
}

function cleanText(value, max = 1200) {
  const text = String(Array.isArray(value) ? value.join(' ') : value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trim()}…` : text;
}

function escapeSolr(value) {
  return String(value || '').replace(/([+\-!(){}[\]^"~*?:\\/])/g, '\\$1').trim();
}

async function fetchJson(url) {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.value;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'Prisma-Catalogo/2.2 (+Stremio addon)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Fonte do catálogo respondeu HTTP ${response.status}`);
  const value = await response.json();
  cache.set(url, { time: Date.now(), value });
  return value;
}

function archiveSearchUrl(catalogId, search, skip) {
  const rows = 60;
  const page = Math.floor(Math.max(0, skip || 0) / rows) + 1;
  let query;

  if (catalogId === 'prisma-animacoes-livres') {
    // Animações antigas da coleção de filmes do Internet Archive.
    query = 'mediatype:movies AND collection:animationandcartoons AND year:[1900 TO 1929]';
  } else {
    // Filmes de longa-metragem até 1929, coleção histórica do Internet Archive.
    query = 'mediatype:movies AND collection:feature_films AND year:[1900 TO 1929]';
  }

  const term = escapeSolr(search);
  if (term) query += ` AND title:(${term})`;

  const params = new URLSearchParams({
    q: query,
    rows: String(rows),
    page: String(page),
    output: 'json',
  });
  ['identifier', 'title', 'description', 'year', 'date', 'creator', 'subject', 'downloads'].forEach((field) => {
    params.append('fl[]', field);
  });
  params.append('sort[]', 'downloads desc');
  return `https://archive.org/advancedsearch.php?${params.toString()}`;
}

function yearOf(doc) {
  const raw = Array.isArray(doc.year) ? doc.year[0] : doc.year;
  const year = Number(raw || String(doc.date || '').slice(0, 4));
  return Number.isFinite(year) && year > 0 ? year : undefined;
}

function metaPreview(doc) {
  const identifier = String(doc.identifier || '');
  const year = yearOf(doc);
  const subjects = (Array.isArray(doc.subject) ? doc.subject : [doc.subject])
    .map((item) => cleanText(item, 60))
    .filter(Boolean)
    .slice(0, 4);

  return {
    id: `${ID_PREFIX}${identifier}`,
    type: 'movie',
    name: cleanText(doc.title, 180) || identifier,
    poster: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    posterShape: 'poster',
    background: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    description: cleanText(doc.description, 700) || undefined,
    releaseInfo: year ? String(year) : undefined,
    year,
    genres: subjects.length ? subjects : undefined,
  };
}

async function catalogArchive(catalogId, extra) {
  const skip = Number(extra.skip || 0);
  const data = await fetchJson(archiveSearchUrl(catalogId, extra.search, skip));
  const docs = data && data.response && Array.isArray(data.response.docs) ? data.response.docs : [];
  return { metas: docs.filter((doc) => doc.identifier && doc.title).map(metaPreview) };
}

function translateMeta(meta, type) {
  const genres = meta.genres || meta.genre || [];
  return {
    ...meta,
    type,
    genres: (Array.isArray(genres) ? genres : [genres]).map((genre) => GENRE_PT[genre] || genre),
    genre: undefined,
  };
}

async function cinemetaCatalog(type, catalogId, extraArgs) {
  const parts = Object.entries(extraArgs)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  const suffix = parts.length ? `/${parts.join('&')}` : '';
  const data = await fetchJson(`https://v3-cinemeta.strem.io/catalog/${type}/${catalogId}${suffix}.json`);
  const metas = data && Array.isArray(data.metas) ? data.metas : [];
  return metas.filter((meta) => meta && meta.id && meta.name).map((meta) => translateMeta(meta, type));
}

function isAlreadyReleased(meta) {
  if (!meta.released) return false;
  const time = Date.parse(meta.released);
  return Number.isFinite(time) && time <= Date.now();
}

async function catalogReleased(type, catalogId, extra) {
  const skip = Math.max(0, Number(extra.skip || 0) || 0);
  const search = cleanText(extra.search, 120);

  if (catalogId.endsWith('-lancamentos')) {
    const currentYear = new Date().getFullYear();
    if (search) {
      const found = await cinemetaCatalog(type, 'top', { search });
      return {
        metas: found
          .filter(isAlreadyReleased)
          .filter((meta) => Number(meta.year || meta.releaseInfo || 0) >= currentYear - 1)
          .sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
          .slice(skip, skip + 100),
      };
    }
    const [current, previous] = await Promise.all([
      cinemetaCatalog(type, 'year', { genre: String(currentYear), skip }),
      cinemetaCatalog(type, 'year', { genre: String(currentYear - 1), skip }),
    ]);
    const seen = new Set();
    const metas = [...current, ...previous].filter(isAlreadyReleased).filter((meta) => {
      if (seen.has(meta.id)) return false;
      seen.add(meta.id);
      return true;
    });
    metas.sort((a, b) => Date.parse(b.released) - Date.parse(a.released));
    return { metas };
  }

  if (catalogId.endsWith('-populares')) {
    return { metas: (await cinemetaCatalog(type, 'top', { search, skip })).filter(isAlreadyReleased) };
  }

  const genre = GENRES.find(([slug]) => catalogId === `prisma-${type}-${slug}`);
  if (!genre) return { metas: [] };
  if (search) {
    const found = await cinemetaCatalog(type, 'top', { search });
    return {
      metas: found
        .filter(isAlreadyReleased)
        .filter((meta) => (meta.genres || []).includes(genre[1]))
        .slice(skip, skip + 100),
    };
  }
  return { metas: (await cinemetaCatalog(type, 'top', { genre: genre[2], skip })).filter(isAlreadyReleased) };
}

function channelMeta(channel, origin) {
  return {
    id: `${TV_PREFIX}${channel.id}`,
    type: 'tv',
    name: channel.name,
    poster: `${origin}/logo.jpg`,
    posterShape: 'landscape',
    background: `${origin}/logo.jpg`,
    logo: `${origin}/logo.jpg`,
    description: channel.m3u ? `${channel.description} Toque em assistir para reproduzir o sinal ao vivo (M3U/HLS) direto no Stremio.` : `${channel.description} Toque em assistir para abrir o serviço oficial: ${channel.service}.`,
    genres: channel.genres,
    website: channel.url,
  };
}

function catalogChannels(extra, origin) {
  const search = cleanText(extra.search, 80).toLowerCase();
  const skip = Math.max(0, Number(extra.skip || 0) || 0);
  const channels = CHANNELS.filter((channel) => {
    if (!search) return true;
    return `${channel.name} ${channel.service}`.toLowerCase().includes(search);
  });
  return { metas: channels.slice(skip).map((channel) => channelMeta(channel, origin)) };
}


const JW_GENRES = {
  act: 'Ação', ani: 'Animação', cmy: 'Comédia', crm: 'Crime', doc: 'Documentário',
  drm: 'Drama', fam: 'Família', fnt: 'Fantasia', hrr: 'Terror', hst: 'História',
  msc: 'Música', mys: 'Mistério', rma: 'Romance', scf: 'Ficção Científica',
  spt: 'Esporte', trl: 'Suspense', war: 'Guerra', wsn: 'Faroeste', eur: 'Europeu',
};

async function catalogStreaming(type, slug, extra) {
  const provider = STREAMINGS.find(([itemSlug]) => itemSlug === slug);
  if (!provider) return { metas: [] };
  const skip = Math.max(0, Number(extra.skip || 0) || 0);
  const search = cleanText(extra.search, 120).toLowerCase();
  const cacheKey = `justwatch:${type}:${slug}`;
  let metas;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    metas = cached.value;
  } else {
    const query = `query GetPopularTitles($country: Country!, $language: Language!, $first: Int!, $filter: TitleFilter) {
      popularTitles(country: $country, first: $first, filter: $filter) {
        edges { node { objectType content(country: $country, language: $language) {
          title originalReleaseYear posterUrl shortDescription
          externalIds { imdbId } genres { shortName } scoring { imdbScore }
        } } }
      }
    }`;
    const response = await fetch('https://apis.justwatch.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; Prisma-Catalogo/2.2)',
      },
      body: JSON.stringify({
        query,
        variables: {
          country: 'BR',
          language: 'pt',
          first: 100,
          filter: { packages: [provider[2]], objectTypes: [type === 'series' ? 'SHOW' : 'MOVIE'] },
        },
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Fonte do catálogo respondeu HTTP ${response.status}`);
    const data = await response.json();
    const edges = data && data.data && data.data.popularTitles ? data.data.popularTitles.edges || [] : [];
    const seen = new Set();
    metas = edges
      .map((edge) => edge && edge.node && edge.node.content)
      .filter((content) => content && content.title && content.externalIds && /^tt\d+$/.test(content.externalIds.imdbId || ''))
      .filter((content) => {
        if (seen.has(content.externalIds.imdbId)) return false;
        seen.add(content.externalIds.imdbId);
        return true;
      })
      .map((content) => {
        const year = Number(content.originalReleaseYear) || undefined;
        const poster = content.posterUrl
          ? `https://images.justwatch.com${content.posterUrl.replace('{profile}', 's332').replace('{format}', 'jpg')}`
          : undefined;
        const score = content.scoring && Number(content.scoring.imdbScore);
        return {
          id: content.externalIds.imdbId,
          type,
          name: cleanText(content.title, 180),
          poster,
          posterShape: 'poster',
          background: poster,
          description: cleanText(content.shortDescription, 700) || undefined,
          releaseInfo: year ? String(year) : undefined,
          year,
          genres: (content.genres || []).map((genre) => JW_GENRES[genre.shortName]).filter(Boolean),
          imdbRating: score ? String(score) : undefined,
        };
      });
    cache.set(cacheKey, { time: Date.now(), value: metas });
  }
  const filtered = search
    ? metas.filter((meta) => meta.name.toLowerCase().includes(search))
    : metas;
  return { metas: filtered.slice(skip, skip + 100) };
}

async function catalog(type, catalogId, extra, origin) {
  if (type === 'tv' && catalogId === 'prisma-canais-abertos') return catalogChannels(extra, origin);
  if (catalogId === 'prisma-classicos-livres' || catalogId === 'prisma-animacoes-livres') {
    return catalogArchive(catalogId, extra);
  }
  if ((type === 'movie' || type === 'series') && catalogId.startsWith(`prisma-${type}-streaming-`)) {
    return catalogStreaming(type, catalogId.slice(`prisma-${type}-streaming-`.length), extra);
  }
  if ((type === 'movie' || type === 'series') && catalogId.startsWith(`prisma-${type}-`)) {
    return catalogReleased(type, catalogId, extra);
  }
  return { metas: [] };
}

async function archiveMetadata(identifier) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,254}$/.test(identifier)) {
    throw new Error('Identificador inválido');
  }
  return fetchJson(`https://archive.org/metadata/${encodeURIComponent(identifier)}`);
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!value) return 'tamanho não informado';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)));
  return `${(value / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function qualityOf(file) {
  const text = `${file.name || ''} ${file.format || ''} ${file.height || ''}`;
  const height = Number(file.height || (text.match(/(2160|1440|1080|720|576|480|360)p?/i) || [])[1]);
  if (height >= 2160) return '4K';
  if (height >= 1080) return '1080p';
  if (height >= 720) return '720p';
  if (height >= 480) return '480p';
  if (height > 0) return `${height}p`;
  if (/h\.?264|mpeg4|mp4/i.test(text)) return 'MP4';
  return 'Original';
}

function playableFiles(metadata) {
  const files = Array.isArray(metadata.files) ? metadata.files : [];
  return files
    .filter((file) => /\.(mp4|m4v|webm|mkv|mov)$/i.test(file.name || ''))
    .filter((file) => !/(sample|trailer|preview|thumb)/i.test(file.name || ''))
    .sort((a, b) => Number(b.size || 0) - Number(a.size || 0))
    .slice(0, 8);
}

async function meta(identifier) {
  const data = await archiveMetadata(identifier);
  const item = data.metadata || {};
  const files = playableFiles(data);
  const main = files[0] || {};
  const year = yearOf(item);
  const subjects = (Array.isArray(item.subject) ? item.subject : String(item.subject || '').split(';'))
    .map((value) => cleanText(value, 60))
    .filter(Boolean)
    .slice(0, 6);
  const runtimeSeconds = Number(main.length || item.runtime || 0);

  return {
    meta: {
      id: `${ID_PREFIX}${identifier}`,
      type: 'movie',
      name: cleanText(item.title, 180) || identifier,
      poster: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      posterShape: 'poster',
      background: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      description: cleanText(item.description, 1600) || 'Filme clássico disponível no Internet Archive.',
      releaseInfo: year ? String(year) : undefined,
      year,
      runtime: runtimeSeconds ? `${Math.max(1, Math.round(runtimeSeconds / 60))} min` : undefined,
      genres: subjects.length ? subjects : undefined,
      director: item.creator ? [cleanText(item.creator, 120)] : undefined,
      website: `https://archive.org/details/${encodeURIComponent(identifier)}`,
    },
  };
}

async function streams(identifier) {
  const data = await archiveMetadata(identifier);
  const item = data.metadata || {};
  const title = cleanText(item.title, 120) || identifier;

  return {
    streams: playableFiles(data).map((file) => {
      const quality = qualityOf(file);
      const extension = path.extname(file.name || '').replace('.', '').toUpperCase() || 'VÍDEO';
      const size = formatBytes(file.size);
      return {
        name: `Prisma Livre\n${quality}`,
        title: [
          title,
          `🎬 Qualidade: ${quality} • ${extension}`,
          `💾 Tamanho: ${size}`,
          '🌐 Servidor: Internet Archive',
          '✅ Catálogo livre, sem torrent',
        ].join('\n'),
        url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(file.name)}`,
        behaviorHints: {
          filename: file.name,
          notWebReady: !/\.(mp4|m4v|webm)$/i.test(file.name || ''),
        },
      };
    }),
  };
}

function channelById(id) {
  return CHANNELS.find((channel) => channel.id === id);
}

function channelStream(channel) {
  const streams = [];
  if (channel.m3u) {
    streams.push({
      name: 'Prisma TV\nAo vivo M3U',
      title: [
        `${channel.name} ao vivo`,
        '▶️ Reproduz direto no Stremio (M3U/HLS)',
        `🌐 Servidor oficial: ${channel.service}`,
        '✅ Canal aberto oficial, sem torrent',
      ].join('\n'),
      url: channel.m3u,
      behaviorHints: { notWebReady: false },
    });
  }
  streams.push({
    name: `Prisma TV\n${channel.service}`,
    title: [
      `${channel.name} ao vivo`,
      `🌐 Servidor oficial: ${channel.service}`,
      '✅ Canal aberto oficial, sem torrent',
      channel.m3u
        ? 'ℹ️ Opção reserva: abre no serviço da emissora.'
        : 'ℹ️ Abre no serviço da emissora; pode pedir conta gratuita conforme o canal.',
    ].join('\n'),
    externalUrl: channel.url,
  });
  return { streams };
}

function channelsPlaylist() {
  const lines = ['#EXTM3U'];
  CHANNELS.filter((channel) => channel.m3u).forEach((channel) => {
    lines.push(`#EXTINF:-1 group-title="TV Ao Vivo",${channel.name}`);
    lines.push(channel.m3u);
  });
  return `${lines.join('\n')}\n`;
}

// ---- Trailers em português (YouTube) ----
async function youtubeSearch(query) {
  const cacheKey = `yt:${query}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS * 6) return cached.value;
  const response = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
    body: JSON.stringify({
      context: { client: { clientName: 'WEB', clientVersion: '2.20241201.00.00', hl: 'pt', gl: 'BR' } },
      query,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return [];
  const data = await response.json();
  const results = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.videoRenderer && node.videoRenderer.videoId) {
      const title = (node.videoRenderer.title.runs || []).map((run) => run.text).join('');
      results.push({ videoId: node.videoRenderer.videoId, title });
    }
    Object.values(node).forEach(walk);
  };
  walk(data);
  cache.set(cacheKey, { time: Date.now(), value: results });
  return results;
}

async function trailerStreams(type, rawId) {
  const imdbId = rawId.split(':')[0];
  let name = '';
  let year = '';
  try {
    const data = await fetchJson(`https://v3-cinemeta.strem.io/meta/${type}/${imdbId}.json`);
    name = (data.meta && data.meta.name) || '';
    year = (data.meta && (data.meta.year || data.meta.releaseInfo)) || '';
  } catch (error) { /* sem metadados, sem trailer */ }
  if (!name) return { streams: [] };

  const queries = [
    `${name} ${year} trailer dublado`.trim(),
    `${name} trailer oficial legendado`,
    `${name} ${year} trailer`.trim(),
  ];
  const seen = new Set();
  const candidates = [];
  for (const query of queries) {
    let found = [];
    try { found = await youtubeSearch(query); } catch (error) { found = []; }
    found.slice(0, 8).forEach((video) => {
      if (seen.has(video.videoId)) return;
      seen.add(video.videoId);
      const title = video.title.toLowerCase();
      if (!title.includes('trailer') && !title.includes('teaser')) return;
      if (/react|reaction|review|análise|analise|crítica|critica|explicado|final explicado/.test(title)) return;
      let score = 0;
      if (title.includes('dublado')) score += 40;
      if (title.includes('legendado')) score += 30;
      if (title.includes('oficial')) score += 10;
      if (year && title.includes(String(year))) score += 5;
      const partOf = (text) => {
        const m = text.toLowerCase().match(/(?:parte|part)\s*(\d|um|dois|três|tres|quatro|one|two|three|four)|\b(ii|iii|iv)\b|\s(2|3|4)(?:\s|:|$)/);
        if (!m) return '';
        const map = { um:'1', one:'1', dois:'2', two:'2', 'três':'3', tres:'3', three:'3', quatro:'4', four:'4', ii:'2', iii:'3', iv:'4' };
        return map[m[1] || m[2]] || m[1] || m[3] || '';
      };
      const wantedPart = partOf(name); const foundPart = partOf(title);
      if (foundPart && wantedPart && foundPart !== wantedPart) score -= 80;
      if (foundPart && !wantedPart) score -= 40;
      candidates.push({ ...video, score });
    });
    if (candidates.some((video) => video.score >= 30)) break;
  }
  candidates.sort((a, b) => b.score - a.score);
  return {
    streams: candidates.slice(0, 3).map((video) => ({
      name: 'Prisma Trailer',
      title: `🎬 Trailer em português\n${video.title}`,
      ytId: video.videoId,
      behaviorHints: { notWebReady: true },
    })),
  };
}

function manifest(origin) {
  return {
    id: 'br.prisma.catalogo.livre',
    version: '2.4.2',
    name: 'Prisma Catálogo',
    description: 'Plugin do Stremio com filmes e séries já lançados organizados em Lançamentos, Populares, Ação, Ficção Científica, Comédia, Drama e outros gêneros, catálogos por streaming (Netflix, Amazon, Disney+, Max, Globoplay e outros), canais de TV ao vivo com reprodução M3U/HLS direta no Stremio, trailers em português e clássicos livres. Sem torrent.',
    logo: `${origin}/logo.jpg`,
    background: `${origin}/logo.jpg`,
    resources: [
      { name: 'catalog', types: ['movie', 'series', 'tv'] },
      { name: 'meta', types: ['movie', 'tv'], idPrefixes: [ID_PREFIX, TV_PREFIX] },
      { name: 'stream', types: ['movie', 'series', 'tv'], idPrefixes: [ID_PREFIX, TV_PREFIX, 'tt'] },
    ],
    types: ['movie', 'series', 'tv'],
    idPrefixes: [ID_PREFIX, TV_PREFIX, 'tt'],
    catalogs: CATALOGS,
    behaviorHints: {
      configurable: false,
      configurationRequired: false,
    },
  };
}

function parseExtra(raw) {
  const extra = {};
  if (!raw) return extra;
  raw.split('&').forEach((pair) => {
    const index = pair.indexOf('=');
    if (index < 0) return;
    const key = decodeURIComponent(pair.slice(0, index));
    const value = decodeURIComponent(pair.slice(index + 1).replace(/\+/g, ' '));
    extra[key] = value;
  });
  return extra;
}

function landing(origin) {
  const manifestUrl = `${origin}/manifest.json`;
  const installUrl = `stremio://${manifestUrl.replace(/^https?:\/\//, '')}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prisma Catálogo</title>
<style>
  body{margin:0;font-family:Arial,sans-serif;background:#0b0b12;color:#fff;display:grid;place-items:center;min-height:100vh}
  main{max-width:720px;padding:32px;text-align:center}
  img{width:180px;height:180px;object-fit:cover;border-radius:28px;box-shadow:0 18px 60px #000}
  h1{font-size:42px;margin:24px 0 8px} p{color:#d6d6e2;line-height:1.6;font-size:18px}
  a.button{display:inline-block;margin-top:18px;padding:16px 26px;border-radius:999px;background:linear-gradient(90deg,#ff2d95,#00cfff,#ff8a00);color:#fff;text-decoration:none;font-weight:700}
  code{display:block;margin-top:22px;padding:14px;background:#171725;border-radius:12px;word-break:break-all;color:#bfefff}
</style>
</head>
<body><main>
<img src="/logo.jpg" alt="Prisma">
<h1>Prisma Catálogo</h1>
<p>Filmes e séries já lançados por Lançamentos, Populares, Ação, Ficção Científica e outros gêneros, canais abertos oficiais e clássicos livres no Stremio, sem torrent.</p>
<a class="button" href="${installUrl}">Instalar no Stremio</a>
<code>${manifestUrl}</code>
<p>Se o botão não abrir, copie o endereço acima e cole na busca de addons do Stremio.</p>
</main></body></html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      });
      res.end();
      return;
    }
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Método não permitido' });

    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const protocol = forwardedProto || (req.socket.encrypted ? 'https' : 'http');
    const origin = `${protocol}://${req.headers.host || `localhost:${PORT}`}`;
    const url = new URL(req.url, origin);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/' || pathname === '/configure') return sendHtml(res, landing(origin));
    if (pathname === '/manifest.json') return sendJson(res, 200, manifest(origin));
    if (pathname === '/canais.m3u') {
      res.writeHead(200, {
        'Content-Type': 'audio/x-mpegurl; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      });
      res.end(channelsPlaylist());
      return;
    }
    if (pathname === '/health') return sendJson(res, 200, { ok: true, addon: 'Prisma Catálogo', version: '2.4.2' });
    if (pathname === '/logo.jpg') {
      const candidates = [
        path.join(__dirname, 'public', 'logo.jpg'),
        path.join(__dirname, 'logo.jpg'),
      ];
      const file = candidates.find((candidate) => fs.existsSync(candidate));
      if (!file) return sendJson(res, 404, { error: 'Logo não encontrado' });
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=86400' });
      fs.createReadStream(file).pipe(res);
      return;
    }

    const match = pathname.match(/^\/(catalog|meta|stream)\/(movie|series|tv)\/([^/]+?)(?:\/([^/]+?))?\.json$/);
    if (!match) return sendJson(res, 404, { error: 'Rota não encontrada' });

    const [, resource, type, rawId, rawExtra] = match;
    const extra = parseExtra(rawExtra || '');

    if (resource === 'catalog') {
      if (!CATALOGS.some((item) => item.type === type && item.id === rawId)) return sendJson(res, 200, { metas: [] });
      return sendJson(res, 200, await catalog(type, rawId, extra, origin));
    }

    if (rawId.startsWith(TV_PREFIX)) {
      const channel = channelById(rawId.slice(TV_PREFIX.length));
      if (!channel) return sendJson(res, 200, resource === 'stream' ? { streams: [] } : { meta: null });
      if (resource === 'meta') return sendJson(res, 200, { meta: channelMeta(channel, origin) });
      return sendJson(res, 200, channelStream(channel));
    }

    if (rawId.startsWith('tt') && resource === 'stream' && (type === 'movie' || type === 'series')) {
      return sendJson(res, 200, await trailerStreams(type, rawId));
    }

    if (!rawId.startsWith(ID_PREFIX)) {
      return sendJson(res, 200, resource === 'stream' ? { streams: [] } : { meta: null });
    }
    const identifier = rawId.slice(ID_PREFIX.length);
    if (resource === 'meta') return sendJson(res, 200, await meta(identifier));
    return sendJson(res, 200, await streams(identifier));
  } catch (error) {
    console.error(error);
    return sendJson(res, 502, { error: 'Não foi possível consultar o catálogo agora.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Prisma Catálogo em http://localhost:${PORT}/manifest.json`);
});
