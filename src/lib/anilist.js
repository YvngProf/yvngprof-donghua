import { CONFIG } from './config';

const FULL_QUERY = `
query($p:Int,$s:[MediaSort],$q:String,$g:String,$st:MediaStatus,$y:Int,$t:[String],$sc:Int){
  Page(page:$p,perPage:24){
    pageInfo{hasNextPage total}
    media(type:ANIME,countryOfOrigin:CN,isAdult:false,sort:$s,search:$q,genre:$g,status:$st,seasonYear:$y,tag_in:$t,averageScore_greater:$sc){
      id
      title{romaji english}
      coverImage{large extraLarge}
      bannerImage
      genres
      description(asHtml:false)
      averageScore
      episodes
      status
      startDate{year}
      siteUrl
      streamingEpisodes{title url site}
      externalLinks{url site type}
      nextAiringEpisode{episode airingAt}
    }
  }
}`;

const FALLBACK_QUERY = `
query($p:Int,$s:[MediaSort],$q:String,$g:String,$st:MediaStatus,$y:Int,$t:[String],$sc:Int){
  Page(page:$p,perPage:24){
    pageInfo{hasNextPage total}
    media(type:ANIME,countryOfOrigin:CN,isAdult:false,sort:$s,search:$q,genre:$g,status:$st,seasonYear:$y,tag_in:$t,averageScore_greater:$sc){
      id
      title{romaji english}
      coverImage{large extraLarge}
      bannerImage
      genres
      description(asHtml:false)
      averageScore
      episodes
      status
      startDate{year}
      siteUrl
      nextAiringEpisode{episode airingAt}
    }
  }
}`;

const cache = new Map();

export function getMediaTitle(m) {
  return m?.title?.english || m?.title?.romaji || 'Untitled';
}

export function cleanSynopsis(html) {
  return String(html || 'No synopsis yet.')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getLatestEpisode(m) {
  if (!m) return '';
  return m.nextAiringEpisode ? m.nextAiringEpisode.episode - 1 : m.episodes || '';
}

export function safeHttpsUrl(url) {
  return /^https:\/\//.test(url || '') ? url : '#';
}

export function extractYoutubeId(url) {
  const match = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(url || '');
  return match ? match[1] : null;
}

export function getEmbedInfo(url) {
  const safe = safeHttpsUrl(url);
  if (safe === '#') return null;

  const yt = extractYoutubeId(safe);
  if (yt) {
    return {
      type: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1`,
      allow: 'autoplay; encrypted-media; fullscreen',
    };
  }

  const vimeo = /vimeo\.com\/(\d+)/.exec(safe);
  if (vimeo) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`,
      allow: 'autoplay; fullscreen',
    };
  }

  const dm = /(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([a-zA-Z0-9]+)/.exec(safe);
  if (dm) {
    return {
      type: 'iframe',
      src: `https://www.dailymotion.com/embed/video/${dm[1]}?autoplay=1`,
      allow: 'autoplay; fullscreen',
    };
  }

  if (/\.(mp4|webm)(\?|$)/i.test(safe)) {
    return { type: 'video', src: safe };
  }

  return {
    type: 'iframe',
    src: safe,
    allow: 'autoplay; fullscreen',
    referrerPolicy: 'no-referrer',
  };
}

export async function fetchAniList(variables) {
  const key = JSON.stringify(variables);
  if (cache.has(key)) return cache.get(key);

  async function send(query) {
    const res = await fetch(CONFIG.ANILIST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });
    const body = await res.text();
    let json;
    try {
      json = JSON.parse(body);
    } catch {
      throw new Error(`AniList returned an unreadable response (HTTP ${res.status}). ${body.slice(0, 220)}`);
    }
    if (!res.ok) {
      throw new Error(`AniList HTTP ${res.status}: ${json.errors?.[0]?.message || body.slice(0, 220)}`);
    }
    if (json.errors?.length) {
      throw new Error(json.errors.map((x) => x.message).join('; '));
    }
    if (!json.data?.Page) {
      throw new Error('AniList did not return catalogue data.');
    }
    return json.data.Page;
  }

  try {
    const data = await send(FULL_QUERY).catch(async (firstError) => {
      console.warn('Full AniList query failed; trying fallback query:', firstError.message);
      try {
        return await send(FALLBACK_QUERY);
      } catch (secondError) {
        throw new Error(`Primary query: ${firstError.message} | Fallback query: ${secondError.message}`);
      }
    });
    cache.set(key, data);
    return data;
  } catch (err) {
    const msg = err?.message || String(err);
    console.error('YvngProf Donghua catalogue error:', msg);
    throw new Error(msg);
  }
}

export function findCachedMedia(id) {
  const numId = Number(id);
  for (const page of cache.values()) {
    const found = page.media?.find((m) => Number(m.id) === numId);
    if (found) return found;
  }
  return null;
}
