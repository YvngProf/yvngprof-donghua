// Builds one watchable, indexable page per on-site episode: watch/<seriesId>/<number>/index.html
// Needs Node 20+, no npm packages. Env: SUPABASE_URL, SUPABASE_SERVICE_KEY

import fs from "node:fs";
import path from "node:path";

const SITE = "https://yvngprof.github.io/yvngprof-donghua";
const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;

export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function trunc(s, n) {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "...";
}

export function parseVideo(u) {
  u = String(u || "").trim();
  if (!/^https:\/\//i.test(u)) return null;
  let m;
  if ((m = /(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/.exec(u)))
    return { type: "embed", host: "YouTube", embed: "https://www.youtube-nocookie.com/embed/" + m[1], page: "https://www.youtube.com/watch?v=" + m[1], thumb: "https://i.ytimg.com/vi/" + m[1] + "/hqdefault.jpg" };
  if ((m = /vimeo\.com\/(\d+)/.exec(u)))
    return { type: "embed", host: "Vimeo", embed: "https://player.vimeo.com/video/" + m[1], page: "https://vimeo.com/" + m[1] };
  if ((m = /(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([a-zA-Z0-9]+)/.exec(u)))
    return { type: "embed", host: "Dailymotion", embed: "https://www.dailymotion.com/embed/video/" + m[1], page: "https://www.dailymotion.com/video/" + m[1], thumb: "https://www.dailymotion.com/thumbnail/video/" + m[1] };
  if (/\.(mp4|webm)(\?|$)/i.test(u)) return { type: "file", host: "", src: u };
  return null;
}

const CSS = ":root{--bg:#07100f;--sf:#0e1b1a;--ink:#eef6f3;--mute:#93a8a2;--line:#1d2f2c;--pri:#3ddc97;--on:#04130d;color-scheme:dark}" +
  "@media(prefers-color-scheme:light){:root{--bg:#f2f8f6;--sf:#fff;--ink:#0d1f1b;--mute:#587069;--line:#d3e4de;--pri:#0e9f6e;--on:#fff;color-scheme:light}}" +
  "*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}" +
  ".w{max-width:980px;margin:0 auto;padding:16px}a{color:var(--pri)}nav{display:flex;justify-content:space-between;gap:12px;padding:6px 0 14px;font-weight:700}" +
  ".pl{aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden}.pl iframe,.pl video{width:100%;height:100%;border:0;display:block}" +
  "h1{font-size:24px;line-height:1.25;margin:16px 0 4px}h2{font-size:18px;margin:26px 0 10px}.m{color:var(--mute);font-size:14px}" +
  ".nv{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.btn{display:inline-block;background:var(--pri);color:var(--on);padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700}.btn.o{background:transparent;color:var(--ink);border:1px solid var(--line)}" +
  ".g{display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:8px}.g a{display:block;text-align:center;padding:10px 0;border:1px solid var(--line);border-radius:10px;background:var(--sf);text-decoration:none;font-weight:700;color:var(--ink)}.g a.on{background:var(--pri);color:var(--on);border-color:var(--pri)}" +
  "footer{margin:32px 0 8px;color:var(--mute);font-size:13px}";

export function renderEpisode(s, epNums, ep, seriesUrl, v) {
  const name = s.title || "Donghua";
  const n = ep.number;
  const url = SITE + "/watch/" + s.id + "/" + n + "/";
  const label = name + " Episode " + n;
  const desc = trunc("Watch " + label + (ep.title ? ": " + ep.title + "." : ".") + " " + (s.synopsis || ""), 158);
  const img = v.thumb || s.banner || s.cover || "";
  const poster = s.cover || s.banner || "";
  const idx = epNums.indexOf(n);
  const prev = idx > 0 ? epNums[idx - 1] : null;
  const next = idx >= 0 && idx < epNums.length - 1 ? epNums[idx + 1] : null;

  const ld = { "@context": "https://schema.org", "@type": "VideoObject", name: label, description: desc, url: url,
    thumbnailUrl: img ? [img] : undefined, uploadDate: ep.created_at || undefined };
  if (v.type === "embed") ld.embedUrl = v.embed; else ld.contentUrl = v.src;
  const ldJson = JSON.stringify(ld).replace(/</g, "\\u003c");

  const player = v.type === "embed"
    ? '<div class="pl"><iframe src="' + esc(v.embed) + '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="' + esc(label) + '"></iframe></div>'
    : '<div class="pl"><video controls playsinline preload="metadata"' + (poster ? ' poster="' + esc(poster) + '"' : "") + ' src="' + esc(v.src) + '"></video></div>';

  const title = "Watch " + label + " | YvngProf Donghua";
  let h = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    "<title>" + esc(title) + "</title>\n" +
    '<meta name="description" content="' + esc(desc) + '">\n<link rel="canonical" href="' + esc(url) + '">\n' +
    '<meta property="og:type" content="video.episode">\n<meta property="og:site_name" content="YvngProf Donghua">\n<meta property="og:title" content="' + esc(title) + '">\n' +
    '<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + esc(url) + '">\n' +
    (img ? '<meta property="og:image" content="' + esc(img) + '">\n<meta name="twitter:card" content="summary_large_image">\n' : "") +
    '<script type="application/ld+json">' + ldJson + "</script>\n<style>" + CSS + "</style>\n</head>\n<body>\n<div class=\"w\">\n" +
    '<nav><a href="' + SITE + '/">YvngProf Donghua</a><a href="' + SITE + '/series/">All series</a></nav>\n' + player + "\n" +
    "<h1>" + esc(label) + "</h1>\n<div class=\"m\">" + esc(ep.title || "") + "</div>\n<div class=\"nv\">" +
    (prev != null ? '<a class="btn o" href="' + SITE + "/watch/" + s.id + "/" + prev + '/">Previous</a>' : "") +
    (next != null ? '<a class="btn" href="' + SITE + "/watch/" + s.id + "/" + next + '/">Next episode</a>' : "") +
    '<a class="btn o" href="' + esc(seriesUrl) + '">About this series</a></div>\n';
  if (v.page) h += '<p class="m">Video not loading? It may be restricted by the uploader. <a href="' + esc(v.page) + '" target="_blank" rel="noopener nofollow">Open it on ' + esc(v.host) + "</a>.</p>\n";
  h += "<h2>All episodes</h2>\n<div class=\"g\">" + epNums.map(k => '<a' + (k === n ? ' class="on"' : "") + ' href="' + SITE + "/watch/" + s.id + "/" + k + '/">' + k + "</a>").join("") + "</div>\n";
  if (s.synopsis) h += "<h2>About " + esc(name) + "</h2>\n<p>" + esc(trunc(s.synopsis, 600)) + "</p>\n";
  h += "<footer>YvngProf Donghua is an independent guide. Videos are embedded from their original hosts and are not stored here. Series data and artwork come from AniList and belong to their owners.</footer>\n</div>\n</body>\n</html>\n";
  return h;
}

export function renderSitemap(urls) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => "<url><loc>" + esc(u.loc) + "</loc>" + (u.lastmod ? "<lastmod>" + esc(u.lastmod) + "</lastmod>" : "") + "</url>").join("\n") + "\n</urlset>\n";
}

async function sbAll(p) {
  if (!SB_URL || !SB_KEY) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
  const out = [];
  for (let off = 0; ; off += 1000) {
    const res = await fetch(SB_URL + "/rest/v1/" + p + "&limit=1000&offset=" + off, { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } });
    if (!res.ok) throw new Error("Supabase " + res.status + " " + (await res.text()));
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

async function main() {
  const series = new Map((await sbAll("series?select=id,title,cover,banner,synopsis")).map(s => [s.id, s]));
  const rows = await sbAll("episodes?select=series_id,number,title,video_url,created_at&order=number.asc");

  const slugs = new Map();
  if (fs.existsSync("series")) for (const d of fs.readdirSync("series")) {
    const m = /(?:^|-)(\d+)$/.exec(d);
    if (m) slugs.set(+m[1], d);
  }

  const bySeries = new Map();
  for (const r of rows) {
    if (!series.has(r.series_id) || !Number.isInteger(r.number) || !parseVideo(r.video_url)) continue;
    if (!bySeries.has(r.series_id)) bySeries.set(r.series_id, new Map());
    bySeries.get(r.series_id).set(r.number, r);
  }

  fs.rmSync("watch", { recursive: true, force: true });
  fs.mkdirSync("watch", { recursive: true });
  const urls = [{ loc: SITE + "/" }];
  let count = 0;
  for (const [sid, eps] of bySeries) {
    const s = series.get(sid);
    const nums = [...eps.keys()].sort((a, b) => a - b);
    const seriesUrl = slugs.has(sid) ? SITE + "/series/" + slugs.get(sid) + "/" : SITE + "/series/";
    for (const n of nums) {
      const ep = eps.get(n);
      const dir = path.join("watch", String(sid), String(n));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "index.html"), renderEpisode(s, nums, ep, seriesUrl, parseVideo(ep.video_url)));
      urls.push({ loc: SITE + "/watch/" + sid + "/" + n + "/", lastmod: ep.created_at ? String(ep.created_at).slice(0, 10) : undefined });
      count++;
    }
  }
  fs.writeFileSync("sitemap-episodes.xml", renderSitemap(urls));
  console.log("Built", count, "episode pages for", bySeries.size, "series.");
}

if (import.meta.url === "file://" + process.argv[1]) main().catch(e => { console.error(e); process.exit(1); });
