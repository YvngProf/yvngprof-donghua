// Builds one SEO page per donghua series plus a sitemap.
// Needs Node 20+, no npm packages. Env (optional but recommended): SUPABASE_URL, SUPABASE_SERVICE_KEY

import fs from "node:fs";
import path from "node:path";

const SITE = "https://yvngprof.github.io/yvngprof-donghua";
const MAX_PAGES = 12; // 12 pages x 50 = up to 600 series from AniList
const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;

const FIELDS = "id title{romaji english native} synonyms coverImage{large extraLarge} genres description(asHtml:false) averageScore episodes status seasonYear startDate{year} nextAiringEpisode{episode airingAt} externalLinks{url site type}";
const LIST_Q = "query($p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage}media(type:ANIME,countryOfOrigin:CN,isAdult:false,sort:POPULARITY_DESC){" + FIELDS + "}}}";
const IDS_Q = "query($ids:[Int]){Page(page:1,perPage:50){media(id_in:$ids,type:ANIME){" + FIELDS + "}}}";

const sleep = ms => new Promise(r => setTimeout(r, ms));

export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function strip(h) {
  return String(h || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
export function trunc(s, n) {
  s = String(s);
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "...";
}
export function nameOf(m) {
  return m.title.english || m.title.romaji || m.title.native || "Donghua";
}
export function slugOf(m) {
  const s = nameOf(m).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return (s ? s + "-" : "") + m.id;
}

const STATUS = {
  RELEASING: "Airing now", FINISHED: "Finished", NOT_YET_RELEASED: "Not yet released",
  HIATUS: "On hiatus", CANCELLED: "Cancelled"
};

const NAV = '<nav><a href="' + SITE + '/">YvngProf Donghua</a><span><a href="' + SITE + '/schedule/">Schedule</a> · <a href="' + SITE + '/series/">All series</a></span></nav>\n';
const FOOTLINKS = '<a href="' + SITE + '/about.html">About</a> · <a href="' + SITE + '/about.html#privacy">Privacy</a> · <a href="' + SITE + '/about.html#copyright">Copyright</a> · <a href="' + SITE + '/about.html#contact">Contact</a>';

export function card(m) {
  const img = (m.coverImage && (m.coverImage.large || m.coverImage.extraLarge)) || "";
  const name = nameOf(m);
  const note = m.nextAiringEpisode ? "Airing · EP " + (m.nextAiringEpisode.episode - 1) : (STATUS[m.status] || "");
  return '<a class="c" href="' + SITE + "/series/" + slugOf(m) + '/" data-n="' + esc(name.toLowerCase()) + '">' +
    (img ? '<img loading="lazy" width="104" height="156" src="' + esc(img) + '" alt="' + esc(name) + ' poster">' : "") +
    esc(name) + "<small>" + esc(note) + "</small></a>";
}

const CSS = ":root{--bg:#07100f;--sf:#0e1b1a;--ink:#eef6f3;--mute:#93a8a2;--line:#1d2f2c;--pri:#3ddc97;--on:#04130d;color-scheme:dark}" +
  "*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}" +
  ".w{max-width:860px;margin:0 auto;padding:16px}a{color:var(--pri)}nav{display:flex;justify-content:space-between;gap:12px;padding:8px 0 16px;font-weight:700}" +
  ".hd{display:grid;grid-template-columns:130px 1fr;gap:16px;align-items:start}.hd img{width:130px;aspect-ratio:2/3;object-fit:cover;border-radius:12px;background:var(--line)}" +
  "h1{font-size:26px;line-height:1.2;margin:0 0 6px}h2{font-size:19px;margin:26px 0 10px}.m{color:var(--mute);font-size:14px}" +
  ".tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.tag{border:1px solid var(--line);border-radius:99px;padding:2px 10px;font-size:13px;color:var(--mute)}" +
  ".box{background:var(--sf);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:12px 0}" +
  ".g{display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:8px}.g a{display:block;text-align:center;padding:10px 0;border:1px solid var(--line);border-radius:10px;background:var(--sf);text-decoration:none;font-weight:700}" +
  ".btn{display:inline-block;background:var(--pri);color:var(--on);padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700;margin:4px 6px 4px 0}" +
  "ul.l{list-style:none;padding:0;margin:0;columns:2 260px;column-gap:24px}ul.l li{padding:4px 0;break-inside:avoid}footer{margin:32px 0 8px;color:var(--mute);font-size:13px}" +
  ".dg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:14px 12px}.c{text-decoration:none;color:var(--ink);font-size:13px;font-weight:700;line-height:1.3}"+
  ".c img{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:10px;background:var(--line);display:block;margin-bottom:6px}.c small{display:block;color:var(--mute);font-weight:400}"+
  ".sc{list-style:none;padding:0;margin:0}.r{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}.r img{width:48px;height:72px;object-fit:cover;border-radius:8px;background:var(--line);flex:none}.r b{display:block;line-height:1.3}.r a{text-decoration:none;color:var(--ink)}.r .t{margin-left:auto;text-align:right;font-size:13px;color:var(--mute);flex:none}"+
  ".sr{width:100%;padding:12px 14px;border-radius:10px;border:1px solid var(--line);background:var(--sf);color:var(--ink);font:inherit;margin:8px 0 16px}"+
  "@media(max-width:520px){.hd{grid-template-columns:100px 1fr}.hd img{width:100px}h1{font-size:22px}}";

function head({ title, desc, url, image, extra }) {
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    "<title>" + esc(title) + "</title>\n" +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + esc(url) + '">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="YvngProf Donghua">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + esc(url) + '">\n' +
    (image ? '<meta property="og:image" content="' + esc(image) + '">\n<meta name="twitter:card" content="summary_large_image">\n' : "") +
    (extra || "") + "<style>" + CSS + "</style>\n</head>\n";
}

export function renderSeries(m, epNums, related) {
  const name = nameOf(m);
  const url = SITE + "/series/" + slugOf(m) + "/";
  const synopsis = strip(m.description) || "Release schedule, episode list and where to watch " + name + ".";
  const desc = trunc(name + ": " + synopsis, 155);
  const img = (m.coverImage && (m.coverImage.extraLarge || m.coverImage.large)) || "";
  const status = STATUS[m.status] || "Donghua";
  const year = m.seasonYear || (m.startDate && m.startDate.year) || "";
  const nx = m.nextAiringEpisode;

  const alts = [m.title.native, m.title.romaji, m.title.english].concat(m.synonyms || [])
    .filter((v, i, a) => v && v !== name && a.indexOf(v) === i).slice(0, 6);

  const ld = {
    "@context": "https://schema.org", "@type": "TVSeries", name: name, description: synopsis.slice(0, 500),
    url: url, genre: m.genres || [], inLanguage: "zh"
  };
  if (img) ld.image = img;
  if (m.episodes) ld.numberOfEpisodes = m.episodes;
  if (year) ld.datePublished = String(year);
  const ldJson = JSON.stringify(ld).replace(/</g, "\\u003c");

  const streams = (m.externalLinks || []).filter(l => l.type === "STREAMING" && /^https:\/\//.test(l.url || ""));
  const eps = (epNums || []).slice().sort((a, b) => b - a);

  let b = "<body>\n<div class=\"w\">\n" + NAV;
  b += '<div class="hd">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(name) + ' poster" width="130" height="195">' : "<div></div>") +
    "<div><h1>" + esc(name) + "</h1><div class=\"m\">" + esc(status) + (year ? " · " + esc(year) : "") +
    (m.episodes ? " · " + esc(m.episodes) + " episodes" : "") + (m.averageScore ? " · Score " + esc(m.averageScore) + "%" : "") + "</div>" +
    '<div class="tags">' + (m.genres || []).map(g => '<span class="tag">' + esc(g) + "</span>").join("") + "</div>" +
    '<a class="btn" href="' + SITE + '/">Open the app</a></div></div>\n';

  if (nx) {
    const utc = new Date(nx.airingAt * 1000).toUTCString().replace(/:\d\d GMT$/, " UTC");
    b += '<div class="box"><b>Next episode:</b> Episode ' + esc(nx.episode) + ' airs <time id="nx" data-at="' + esc(nx.airingAt) + '" datetime="' +
      new Date(nx.airingAt * 1000).toISOString() + '">' + esc(utc) + '</time> <span id="cd"></span></div>\n';
  }
  if (alts.length) b += '<p class="m">Also known as: ' + alts.map(esc).join(" · ") + "</p>\n";
  b += "<h2>About " + esc(name) + "</h2>\n<p>" + esc(synopsis) + "</p>\n";
  if (eps.length) {
    b += "<h2>Watch on YvngProf Donghua</h2>\n<div class=\"g\">" +
      eps.map(n => '<a href="' + SITE + "/watch/" + m.id + "/" + n + '/">EP ' + n + "</a>").join("") + "</div>\n";
  }
  if (streams.length) {
    b += "<h2>Official streams</h2>\n<div>" +
      streams.map(l => '<a class="btn" target="_blank" rel="noopener nofollow" href="' + esc(l.url) + '">' + esc(l.site) + "</a>").join("") + "</div>\n";
  }
  if (related && related.length) b += "<h2>You may also like</h2>\n<div class=\"dg\">" + related.map(card).join("") + "</div>\n";
  b += "<footer>YvngProf Donghua is an independent guide and does not host video files. Series data and artwork come from AniList and belong to their owners.<br>" + FOOTLINKS + "</footer>\n</div>\n";
  if (nx) {
    b += '<script>(function(){var t=document.getElementById("nx");if(!t)return;var c=document.getElementById("cd"),at=+t.getAttribute("data-at")*1000;' +
      't.textContent=new Date(at).toLocaleString([],{weekday:"short",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});' +
      'function u(){var s=Math.max(0,Math.floor((at-Date.now())/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);' +
      'c.textContent=s?"(in "+(d?d+"d ":"")+h+"h "+m+"m)":"(out now)"}u();setInterval(u,30000)})()</script>\n';
  }
  b += "</body>\n</html>\n";

  const title = name + " Episodes, Release Date and Where to Watch | YvngProf Donghua";
  return head({ title: title, desc: desc, url: url, image: img, extra: '<script type="application/ld+json">' + ldJson + "</script>\n" }) + b;
}

export function renderDirectory(list) {
  const url = SITE + "/series/";
  const desc = "Browse " + list.length + " donghua (Chinese animation) series with release schedules, episode lists and where to watch.";
  const cards = list.map(card).join("");
  return head({ title: "All Donghua Series | YvngProf Donghua", desc: desc, url: url }) +
    '<body>\n<div class="w">\n" + NAV + "<h1>All donghua series</h1>\n<p class="m">' + list.length + ' series, most popular first</p>\n' +
    '<input class="sr" id="q" type="search" placeholder="Search series" aria-label="Search series">\n<div class="dg" id="dg">' + cards + "</div>\n</div>\n" +
    '<script>(function(){var q=document.getElementById("q"),cs=[].slice.call(document.querySelectorAll("#dg .c"));' +
    'q.addEventListener("input",function(){var v=q.value.trim().toLowerCase();cs.forEach(function(c){c.style.display=!v||c.getAttribute("data-n").indexOf(v)>-1?"":"none"})})})()</script>\n</body>\n</html>\n';
}

export function renderSchedule(list) {
  const url = SITE + "/schedule/";
  const up = list.filter(m => m.nextAiringEpisode).sort((a, b) => a.nextAiringEpisode.airingAt - b.nextAiringEpisode.airingAt);
  const desc = "Donghua release schedule: when the next episode of " + up.length + " airing Chinese animation series comes out, with live countdowns in your local time.";
  const rows = up.map(m => {
    const nx = m.nextAiringEpisode;
    const img = (m.coverImage && (m.coverImage.large || m.coverImage.extraLarge)) || "";
    const utc = new Date(nx.airingAt * 1000).toUTCString().replace(/:\d\d GMT$/, " UTC");
    return '<li class="r">' + (img ? '<img loading="lazy" width="48" height="72" src="' + esc(img) + '" alt="">' : "") +
      '<div><a href="' + SITE + "/series/" + slugOf(m) + '/"><b>' + esc(nameOf(m)) + '</b></a><span class="m">Episode ' + esc(nx.episode) + "</span></div>" +
      '<div class="t"><time data-at="' + esc(nx.airingAt) + '" datetime="' + new Date(nx.airingAt * 1000).toISOString() + '">' + esc(utc) + '</time><br><span class="cd"></span></div></li>';
  }).join("");
  const script = '<script>(function(){function f(s){var d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return s<=0?"out now":"in "+(d?d+"d ":"")+h+"h "+m+"m"}' +
    'var ts=[].slice.call(document.querySelectorAll("time[data-at]"));function u(){ts.forEach(function(t){var at=+t.getAttribute("data-at")*1000;' +
    't.textContent=new Date(at).toLocaleString([],{weekday:"short",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});' +
    'var c=t.parentNode.querySelector(".cd");if(c)c.textContent=f(Math.floor((at-Date.now())/1000))})}u();setInterval(u,30000)})()</script>';
  return head({ title: "Donghua Release Schedule: When New Episodes Air | YvngProf Donghua", desc: desc, url: url }) +
    "<body>\n<div class=\"w\">\n" + NAV + "<h1>Donghua release schedule</h1>\n<p class=\"m\">Next episode times for " + up.length + " airing series, shown in your local time. Updated daily.</p>\n" +
    (up.length ? '<ul class="sc">' + rows + "</ul>\n" : "<p>No upcoming episodes are listed right now. Check back soon.</p>\n") +
    "<footer>Times come from AniList and can change. " + FOOTLINKS + "</footer>\n</div>\n" + script + "\n</body>\n</html>\n";
}

export function renderSitemap(list, today) {
  const urls = [SITE + "/", SITE + "/series/", SITE + "/schedule/", SITE + "/about.html"].concat(list.map(m => SITE + "/series/" + slugOf(m) + "/"));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => "<url><loc>" + esc(u) + "</loc><lastmod>" + today + "</lastmod></url>").join("\n") + "\n</urlset>\n";
}

async function anilist(query, variables) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: query, variables: variables })
    });
    if (res.status === 429) { await sleep(((+res.headers.get("retry-after") || 30) + 1) * 1000); continue; }
    if (!res.ok) throw new Error("AniList HTTP " + res.status);
    const j = await res.json();
    if (j.errors) throw new Error(j.errors[0].message);
    return j.data.Page;
  }
  throw new Error("AniList rate limited");
}

async function sbGetAll(pathAndQuery) {
  if (!SB_URL || !SB_KEY) return [];
  const out = [];
  for (let off = 0; ; off += 1000) {
    const res = await fetch(SB_URL + "/rest/v1/" + pathAndQuery + "&limit=1000&offset=" + off, {
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }
    });
    if (!res.ok) throw new Error("Supabase " + res.status + " " + (await res.text()));
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

async function main() {
  if (!SB_URL || !SB_KEY) console.warn("No Supabase keys: pages will have no on-site episode lists.");
  const byId = new Map();

  for (let p = 1; p <= MAX_PAGES; p++) {
    const d = await anilist(LIST_Q, { p: p });
    d.media.forEach(m => byId.set(m.id, m));
    console.log("AniList page", p, "total", byId.size);
    if (!d.pageInfo.hasNextPage) break;
    await sleep(1200);
  }

  const siteIds = (await sbGetAll("series?select=id")).map(r => r.id);
  const missing = siteIds.filter(id => !byId.has(id));
  for (let i = 0; i < missing.length; i += 50) {
    const d = await anilist(IDS_Q, { ids: missing.slice(i, i + 50) });
    d.media.forEach(m => byId.set(m.id, m));
    await sleep(1200);
  }

  if (byId.size < 20) throw new Error("Only " + byId.size + " series fetched, keeping existing pages.");

  const epMap = new Map();
  (await sbGetAll("episodes?select=series_id,number")).forEach(r => {
    if (!epMap.has(r.series_id)) epMap.set(r.series_id, []);
    epMap.get(r.series_id).push(r.number);
  });

  const list = [...byId.values()];
  fs.rmSync("series", { recursive: true, force: true });
  fs.mkdirSync("series", { recursive: true });
  const order = new Map(list.map((m, i) => [m.id, i]));
  const gen = new Map(list.map(m => [m.id, new Set(m.genres || [])]));
  const relatedOf = m => list.filter(o => o.id !== m.id)
    .map(o => ({ o: o, s: [...gen.get(o.id)].filter(g => gen.get(m.id).has(g)).length }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s || order.get(a.o.id) - order.get(b.o.id)).slice(0, 8).map(x => x.o);
  for (const m of list) {
    const dir = path.join("series", slugOf(m));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderSeries(m, epMap.get(m.id), relatedOf(m)));
  }
  fs.rmSync("schedule", { recursive: true, force: true });
  fs.mkdirSync("schedule", { recursive: true });
  fs.writeFileSync(path.join("schedule", "index.html"), renderSchedule(list));
  fs.writeFileSync(path.join("series", "index.html"), renderDirectory(list));
  fs.writeFileSync("sitemap.xml", renderSitemap(list, new Date().toISOString().slice(0, 10)));
  console.log("Built", list.length, "series pages, directory and sitemap.");
}

if (import.meta.url === "file://" + process.argv[1]) main().catch(e => { console.error(e); process.exit(1); });
