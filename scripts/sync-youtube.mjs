// Pulls new episodes from YouTube playlist feeds into Supabase.
// Needs Node 20+. No npm packages. Env: SUPABASE_URL, SUPABASE_SERVICE_KEY

const URL_BASE = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;

const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

const SKIP = /\b(trailer|teaser|preview|pv|recap|clip|ost|making of|behind the scenes)\b/i;
const DEFAULTS = [
  /S\d+\s*E0*(\d{1,4})/i,
  /(?:episode|eps?\.?)\s*#?0*(\d{1,4})/i,
  /\bE0*(\d{1,4})\b/,
  /\u7b2c\s*(\d{1,4})\s*\u96c6/,
  /\[(\d{1,4})\]/
];

export function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'");
}

export function parseFeed(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => {
    const b = m[1];
    return {
      id: (/<yt:videoId>([^<]+)</.exec(b) || [])[1],
      title: decode((/<title>([^<]*)</.exec(b) || [])[1] || ""),
      published: (/<published>([^<]+)</.exec(b) || [])[1]
    };
  }).filter(e => e.id);
}

export function parseEpisode(title, custom) {
  if (SKIP.test(title)) return null;
  const list = custom ? [new RegExp(custom, "i")] : DEFAULTS;
  for (const re of list) {
    const r = re.exec(title);
    if (r && r[1]) return +r[1];
  }
  return null;
}

async function sb(path, opts = {}) {
  const res = await fetch(URL_BASE + "/rest/v1/" + path, { headers: H, ...opts });
  if (!res.ok) throw new Error(res.status + " " + (await res.text()));
  return opts.method === "POST" ? null : res.json();
}

async function main() {
  if (!URL_BASE || !KEY) { console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY"); process.exit(1); }
  const sources = await sb("sources?enabled=eq.true&select=*");
  console.log("Sources:", sources.length);
  let added = 0;

  for (const s of sources) {
    try {
      const res = await fetch("https://www.youtube.com/feeds/videos.xml?playlist_id=" + encodeURIComponent(s.playlist_id));
      if (!res.ok) { console.warn("Feed failed", s.playlist_id, res.status); continue; }
      const entries = parseFeed(await res.text());

      const have = new Set((await sb(`episodes?series_id=eq.${s.series_id}&select=number`)).map(e => e.number));
      const rows = [];
      for (const e of entries) {
        const n = parseEpisode(e.title, s.episode_regex);
        if (n == null) { console.log("  skipped (no episode number):", e.title); continue; }
        if (have.has(n)) continue;
        have.add(n);
        rows.push({
          series_id: s.series_id,
          number: n,
          title: null,
          video_url: "https://www.youtube.com/watch?v=" + e.id,
          quality: s.quality || "HD",
          created_at: e.published
        });
      }
      if (rows.length) {
        await sb("episodes", { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(rows) });
        added += rows.length;
        console.log(`Series ${s.series_id}: added episodes`, rows.map(r => r.number).join(", "));
      }
    } catch (err) {
      console.warn("Source error", s.series_id, err.message);
    }
  }
  console.log("Done. New episodes:", added);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
