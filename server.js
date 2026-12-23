'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ICON_FILMES_B64 = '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';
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


async function dailymotionTrailer(name, ytTitle) {
  try {
    const base = (ytTitle || '').split(/[|\-–]/)[0].replace(/trailer.*$/i, '').trim();
    const queries = [...new Set([base, name].filter(Boolean))];
    let list = [];
    for (const query of queries) {
      const q = encodeURIComponent(`${query} trailer dublado`);
      const data = await fetchJson(`https://api.dailymotion.com/videos?search=${q}&fields=id,title&limit=5`);
      list = list.concat(data.list || []);
      if (list.some((v) => v.title.toLowerCase().includes('dublado'))) break;
    }
    const data = { list };
    const partOf = (text) => {
      const m = text.toLowerCase().match(/(?:parte|part)\s*(\d|um|dois|três|tres|quatro|one|two|three|four)|\b(ii|iii|iv)\b|\s(2|3|4)(?:\s|:|$)/);
      if (!m) return '';
      const map = { um:'1', one:'1', dois:'2', two:'2', 'três':'3', tres:'3', three:'3', quatro:'4', four:'4', ii:'2', iii:'3', iv:'4' };
      return map[m[1] || m[2]] || m[1] || m[3] || '';
    };
    const wanted = partOf(name);
    const hit = (data.list || []).find((v) => {
      const t = v.title.toLowerCase();
      if (!t.includes('trailer') || !t.includes('dublado')) return false;
      const found = partOf(t);
      return !(found && wanted && found !== wanted) && !(found && !wanted);
    });
    if (!hit) return null;
    const meta = await fetchJson(`https://www.dailymotion.com/player/metadata/video/${hit.id}`);
    const auto = meta.qualities && meta.qualities.auto && meta.qualities.auto[0];
    if (!auto || !auto.url) return null;
    return { name: 'Prisma Trailer', title: `🎬 Trailer dublado (Dailymotion)\n${hit.title}`, url: auto.url, behaviorHints: { notWebReady: true } };
  } catch (error) { return null; }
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
  const dm = await dailymotionTrailer(name, candidates[0] && candidates[0].title);
  return {
    streams: [...(dm ? [dm] : []), ...candidates.slice(0, 3).map((video) => ({
      name: 'Prisma Trailer',
      title: `🎬 Trailer em português\n${video.title}`,
      ytId: video.videoId,
      behaviorHints: { notWebReady: true },
    }))],
  };
}

function manifest(origin) {
  return {
    id: 'br.prisma.catalogo.livre',
    version: '2.4.4',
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
    if (pathname === '/icon-filmes.png') {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    res.end(Buffer.from(ICON_FILMES_B64, 'base64'));
    return;
  }
  if (pathname === '/canais.m3u') {
      res.writeHead(200, {
        'Content-Type': 'audio/x-mpegurl; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      });
      res.end(channelsPlaylist());
      return;
    }
    if (pathname === '/health') return sendJson(res, 200, { ok: true, addon: 'Prisma Catálogo', version: '2.4.4' });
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
