/* YvngProf Donghua — Bulk Import extension
   Add <script src="bulk-import.js"></script> immediately before </body>.
   Uses the existing global Supabase/AniList functions and admin session. */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function getTitle(m) {
    return (m.title && (m.title.english || m.title.romaji)) || "Untitled Donghua";
  }
  function synopsis(m) {
    return String(m.description || "No synopsis yet.")
      .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
  function getExistingIds() {
    return new Set((window.cms && window.cms.series ? window.cms.series : [])
      .map(function (s) { return String(s.id); }));
  }

  var selected = new Set();
  var results = [];
  var mode = "popular";
  var timer = null;
  var busy = false;

  var style = document.createElement("style");
  style.textContent = `
    #bulkBox{border:1px solid var(--line);border-radius:12px;padding:14px;margin:12px 0;background:var(--bg)}
    #bulkBox h4{font:800 18px var(--hd);margin:0 0 8px}
    #bulkBox .bulk-tools{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
    #bulkBox .bulk-tools input{flex:1;min-width:150px}
    #bulkBox .bulk-results{display:grid;gap:8px;max-height:340px;overflow:auto;margin:10px 0}
    #bulkBox .bulk-result{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
    #bulkBox .bulk-result img{width:42px;height:60px;object-fit:cover;border-radius:6px;background:var(--line);flex:none}
    #bulkBox .bulk-result label{display:flex;align-items:center;gap:10px;min-width:0;flex:1;cursor:pointer}
    #bulkBox .bulk-result span{min-width:0;overflow-wrap:anywhere}
    #bulkBox .bulk-result small{display:block;color:var(--mute)}
    #bulkBox .bulk-result input{width:auto;flex:none}
    #bulkBox .bulk-status{font-size:13px;color:var(--mute);min-height:20px}
    #bulkBox .bulk-actions{display:flex;gap:8px;flex-wrap:wrap}
    #bulkBox button:disabled{opacity:.45;cursor:not-allowed}
  `;
  document.head.appendChild(style);

  function ensurePanel() {
    var adminForm = $("ddlg");
    var search = $("asr");
    if (!adminForm || !search || $("bulkBox")) return !!$("bulkBox");

    var box = document.createElement("section");
    box.id = "bulkBox";
    box.innerHTML = `
      <h4>Bulk import Donghua</h4>
      <div class="msg">Find several titles and add them to your catalogue together. Existing titles are automatically skipped.</div>
      <div class="bulk-tools">
        <input id="bulkSearch" type="search" placeholder="Search Donghua titles…" aria-label="Search Donghua titles">
        <button class="ib" id="bulkSearchBtn" type="button">Search</button>
        <button class="ib" id="bulkPopularBtn" type="button">Popular titles</button>
      </div>
      <div class="bulk-tools">
        <button class="ib" id="bulkSelect" type="button">Select all available</button>
        <button class="ib" id="bulkClear" type="button">Clear selection</button>
      </div>
      <div class="bulk-status" id="bulkCount" role="status">Loading popular Donghua…</div>
      <div class="bulk-results" id="bulkResults"></div>
      <div class="bulk-actions">
        <button class="btn p" id="bulkImport" type="button" disabled>Import selected (0)</button>
      </div>
      <div class="bulk-status" id="bulkStatus" role="status"></div>
    `;
    search.insertAdjacentElement("afterend", box);

    $("bulkSearchBtn").addEventListener("click", function () { searchTitles(); });
    $("bulkSearch").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); searchTitles(); }
    });
    $("bulkSearch").addEventListener("input", function () {
      clearTimeout(timer);
      var value = this.value.trim();
      if (!value) return;
      timer = setTimeout(searchTitles, 450);
    });
    $("bulkPopularBtn").addEventListener("click", loadPopular);
    $("bulkSelect").addEventListener("click", selectAvailable);
    $("bulkClear").addEventListener("click", function () {
      selected.clear(); renderResults(); updateCount();
    });
    $("bulkImport").addEventListener("click", importSelected);
    $("bulkResults").addEventListener("change", function (e) {
      var input = e.target.closest("[data-bulk-id]");
      if (!input) return;
      var id = String(input.dataset.bulkId);
      if (input.checked) selected.add(id); else selected.delete(id);
      updateCount();
    });
    loadPopular();
    return true;
  }

  function setStatus(message) {
    if ($("bulkStatus")) $("bulkStatus").textContent = message || "";
  }

  function renderResults() {
    var host = $("bulkResults");
    if (!host) return;
    var existing = getExistingIds();
    if (!results.length) {
      host.innerHTML = '<div class="empty">No titles to display. Try another search.</div>';
      updateCount();
      return;
    }
    host.innerHTML = results.map(function (m) {
      var id = String(m.id);
      var already = existing.has(id);
      var cover = m.coverImage && (m.coverImage.large || m.coverImage.extraLarge) || "";
      var checked = selected.has(id);
      return '<div class="bulk-result">' +
        '<label><input type="checkbox" data-bulk-id="' + esc(id) + '"' +
        (checked && !already ? " checked" : "") + (already ? " disabled" : "") + '>' +
        '<img src="' + esc(cover) + '" alt="" loading="lazy">' +
        '<span><b>' + esc(getTitle(m)) + '</b><small>' +
        esc((m.startDate && m.startDate.year) || "Year unknown") + " · " +
        esc((m.genres || []).slice(0, 3).join(", ") || "Donghua") +
        (already ? " · Already in catalogue" : "") +
        '</small></span></label></div>';
    }).join("");
    updateCount();
  }

  function updateCount() {
    var existing = getExistingIds();
    var available = results.filter(function (m) { return !existing.has(String(m.id)); }).length;
    var chosen = Array.from(selected).filter(function (id) {
      return !existing.has(id) && results.some(function (m) { return String(m.id) === id; });
    }).length;
    if ($("bulkCount")) $("bulkCount").textContent =
      results.length + " results · " + available + " available · " + chosen + " selected";
    if ($("bulkImport")) {
      $("bulkImport").textContent = "Import selected (" + chosen + ")";
      $("bulkImport").disabled = busy || chosen === 0;
    }
  }

  function runQuery(vars, label) {
    if (typeof window.api !== "function") {
      setStatus("AniList connection is not ready. Reload the page and try again.");
      return;
    }
    setStatus(label || "Loading…");
    $("bulkResults").innerHTML = '<div class="msg">Loading titles…</div>';
    window.api(vars).then(function (data) {
      results = (data && data.media) || [];
      var found = new Set(results.map(function (m) { return String(m.id); }));
      selected = new Set(Array.from(selected).filter(function (id) { return found.has(id); }));
      renderResults();
      setStatus(results.length ? "Select the titles you want to add." : "No matching titles found.");
    }).catch(function (err) {
      $("bulkResults").innerHTML = '<div class="empty">Could not load titles. Check your connection and try again.</div>';
      setStatus("AniList error: " + (err && err.message ? err.message : "Unknown error"));
    });
  }

  function loadPopular() {
    mode = "popular";
    if ($("bulkSearch")) $("bulkSearch").value = "";
    runQuery({p:1,s:["POPULARITY_DESC"],st:"RELEASING"}, "Loading popular Donghua…");
  }

  function searchTitles() {
    var q = $("bulkSearch") ? $("bulkSearch").value.trim() : "";
    if (!q) { loadPopular(); return; }
    mode = "search";
    runQuery({p:1,s:["SEARCH_MATCH"],q:q}, "Searching AniList…");
  }

  function selectAvailable() {
    var existing = getExistingIds();
    results.forEach(function (m) {
      var id = String(m.id);
      if (!existing.has(id)) selected.add(id);
    });
    renderResults();
  }

  function importSelected() {
    if (busy) return;
    var db = window.sb;
    if (!db || !window.user || !window.isAdmin) {
      setStatus("Please sign in with an administrator account before importing.");
      return;
    }
    var existing = getExistingIds();
    var chosen = results.filter(function (m) {
      return selected.has(String(m.id)) && !existing.has(String(m.id));
    });
    if (!chosen.length) { setStatus("Select at least one new title."); return; }

    var rows = chosen.map(function (m) {
      var next = m.nextAiringEpisode;
      var date = next ? new Date(next.airingAt * 1000) : null;
      return {
        id: m.id,
        title: getTitle(m),
        cover: m.coverImage && (m.coverImage.large || m.coverImage.extraLarge) || null,
        banner: m.bannerImage || null,
        synopsis: synopsis(m.description),
        genres: m.genres || [],
        air_day: date ? (date.getDay() + 6) % 7 : null,
        air_time: date ? date.toTimeString().slice(0, 5) : null
      };
    });

    busy = true;
    updateCount();
    setStatus("Importing " + rows.length + " title(s)…");
    db.from("series").upsert(rows, {onConflict:"id"}).then(function (response) {
      busy = false;
      if (response.error) {
        setStatus("Import failed: " + response.error.message);
        updateCount();
        return;
      }
      var imported = new Set(rows.map(function (r) { return String(r.id); }));
      selected.clear();
      setStatus("Successfully imported " + rows.length + " title(s). Refreshing your catalogue…");
      if (typeof window.loadCms === "function") {
        window.loadCms();
      }
      setTimeout(function () {
        renderResults();
        setStatus("Done! " + rows.length + " title(s) added. You can now publish episodes for them.");
      }, 900);
    }).catch(function (err) {
      busy = false;
      setStatus("Import failed: " + (err && err.message ? err.message : "Unknown error"));
      updateCount();
    });
  }

  /* Fix the previous missing-created_at dependency. Keep the same table fields
     and sort by a timestamp only when the returned rows actually have one. */
  function installEpisodeLoader() {
    if (!window.sb || typeof window.adminRefresh !== "function") return;
    window.loadCms = function () {
      if (!window.sb) return;
      Promise.all([
        window.sb.from("series").select("*"),
        window.sb.from("episodes").select("*").limit(300)
      ]).then(function (responses) {
        var seriesResponse = responses[0], episodeResponse = responses[1];
        if (seriesResponse.error) throw seriesResponse.error;
        if (episodeResponse.error) throw episodeResponse.error;
        window.cms.series = seriesResponse.data || [];
        window.cms.eps = episodeResponse.data || [];
        var dateField = ["created_at", "published_at", "updated_at"].find(function (field) {
          return window.cms.eps.some(function (e) { return e[field]; });
        });
        if (dateField) {
          window.cms.eps.sort(function (a, b) {
            return String(b[dateField] || "").localeCompare(String(a[dateField] || ""));
          });
        }
        var media = window.cms.series.map(function (s) {
          var latest = window.cms.eps.filter(function (e) {
            return String(e.series_id) === String(s.id);
          }).sort(function (a, b) { return Number(b.number) - Number(a.number); })[0];
          return {
            id:s.id, title:{romaji:s.title}, coverImage:{large:s.cover,extraLarge:s.cover},
            bannerImage:s.banner, genres:s.genres || [], description:s.synopsis,
            episodes:latest ? latest.number : 0,
            _t:latest && dateField ? latest[dateField] : ""
          };
        });
        window.cache.cms = {media:media};
        var withEpisodes = media.filter(function (m) { return m.episodes; });
        if (dateField) withEpisodes.sort(function (a, b) {
          return String(b._t || "").localeCompare(String(a._t || ""));
        });
        if ($("recent") && withEpisodes.length) {
          $("recent").innerHTML = withEpisodes.map(function (m) { return window.card(m, 1); }).join("");
        }
        window.adminRefresh();
        if (typeof window.route === "function") window.route();
      }).catch(function (err) {
        console.error("Could not load the Supabase catalogue:", err);
        var status = $("amsg");
        if (status) status.textContent = "Catalogue loading error: " + (err.message || "Check Supabase settings.");
      });
    };
  }

  function start() {
    if (!ensurePanel()) return;
    installEpisodeLoader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  var attempts = 0;
  var retry = setInterval(function () {
    attempts++;
    if ($("bulkBox")) { clearInterval(retry); return; }
    start();
    if (attempts > 20) clearInterval(retry);
  }, 250);
})();
