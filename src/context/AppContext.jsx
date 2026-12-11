import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { findCachedMedia, getMediaTitle } from '../lib/anilist';

const AppContext = createContext(null);

function loadLocalWatchlist() {
  try {
    return JSON.parse(localStorage.getItem('wl') || '[]');
  } catch {
    return [];
  }
}

function loadLocalHistory() {
  try {
    return JSON.parse(localStorage.getItem('hist') || '[]');
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [watchlist, setWatchlist] = useState(loadLocalWatchlist);
  const [history, setHistory] = useState(loadLocalHistory);
  const [cms, setCms] = useState({ series: [], eps: [], sources: [], error: '' });

  const [activeSeriesId, setActiveSeriesId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const saveLocalWatchlist = useCallback((items) => {
    try {
      localStorage.setItem('wl', JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, []);

  const checkAdmin = useCallback(async (u) => {
    if (!supabase || !u) {
      setIsAdmin(false);
      return;
    }
    try {
      const { data } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', u.id);
      setIsAdmin(Boolean(data && data.length));
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const syncWatchlist = useCallback(
    async (u) => {
      if (!supabase || !u) return;
      try {
        const { data } = await supabase
          .from('watchlist')
          .select('media_id,title,cover')
          .eq('user_id', u.id);
        const remote = (data || []).map((x) => ({
          id: x.media_id,
          t: x.title,
          c: x.cover,
        }));
        setWatchlist((local) => {
          local.forEach((l) => {
            if (!remote.some((x) => x.id === l.id)) {
              supabase
                .from('watchlist')
                .upsert({ user_id: u.id, media_id: l.id, title: l.t, cover: l.c })
                .then(() => {});
            }
          });
          const remoteIds = new Set(remote.map((x) => x.id));
          const merged = remote.concat(local.filter((l) => !remoteIds.has(l.id)));
          saveLocalWatchlist(merged);
          return merged;
        });
      } catch {
        // ignore sync errors
      }
    },
    [saveLocalWatchlist]
  );

  const loadCms = useCallback(async () => {
    if (!supabase) return;
    try {
      const [seriesRes, epsRes, sourcesRes] = await Promise.all([
        supabase.from('series').select('*'),
        supabase.from('episodes').select('*').order('created_at', { ascending: false }).limit(300),
        supabase.from('episode_sources').select('*').eq('status', 'available'),
      ]);
      const errors = [seriesRes.error, epsRes.error, sourcesRes.error].filter(Boolean);
      setCms({
        series: seriesRes.data || [],
        eps: epsRes.data || [],
        sources: sourcesRes.data || [],
        error: errors.length
          ? `Database loading issue: ${errors.map((x) => x.message).join(' · ')}`
          : '',
      });
    } catch (err) {
      setCms((prev) => ({
        ...prev,
        error: `Could not load site episodes: ${err.message}`,
      }));
    }
  }, []);

  useEffect(() => {
    loadCms();
    if (!supabase) return;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        const u = data?.session?.user || null;
        setUser(u);
        checkAdmin(u);
        if (u) syncWatchlist(u);
      })
      .catch((err) => {
        console.warn('Supabase session error:', err.message);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      setUser(u);
      checkAdmin(u);
      if (u) syncWatchlist(u);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [checkAdmin, loadCms, syncWatchlist]);

  const cmsMedia = useMemo(() => {
    return cms.series.map((s) => {
      const latestEp = cms.eps
        .filter((e) => String(e.series_id) === String(s.id))
        .sort((a, b) => b.number - a.number)[0];
      return {
        id: s.id,
        title: { romaji: s.title },
        coverImage: { large: s.cover, extraLarge: s.cover },
        bannerImage: s.banner,
        genres: s.genres || [],
        description: s.synopsis,
        episodes: latestEp ? latestEp.number : 0,
        _t: latestEp ? latestEp.created_at : '',
      };
    });
  }, [cms.series, cms.eps]);

  const hasInWatchlist = useCallback(
    (id) => watchlist.some((x) => Number(x.id) === Number(id)),
    [watchlist]
  );

  const toggleWatchlist = useCallback(
    (media) => {
      if (!media) return;
      const item = {
        id: Number(media.id),
        t: getMediaTitle(media),
        c: media.coverImage?.large || media.cover || '',
      };
      setWatchlist((prev) => {
        const exists = prev.some((x) => Number(x.id) === item.id);
        const next = exists
          ? prev.filter((x) => Number(x.id) !== item.id)
          : [...prev, item];
        saveLocalWatchlist(next);

        if (supabase && user) {
          if (exists) {
            supabase
              .from('watchlist')
              .delete()
              .eq('user_id', user.id)
              .eq('media_id', item.id)
              .then(() => {});
          } else {
            supabase
              .from('watchlist')
              .upsert({ user_id: user.id, media_id: item.id, title: item.t, cover: item.c })
              .then(() => {});
          }
        }
        return next;
      });
    },
    [saveLocalWatchlist, user]
  );

  const saveHistory = useCallback((series, episodeNum) => {
    if (!series) return;
    setHistory((prev) => {
      const next = [
        { id: series.id, n: episodeNum, t: series.title, c: series.cover },
        ...prev.filter((x) => Number(x.id) !== Number(series.id)),
      ].slice(0, 20);
      try {
        localStorage.setItem('hist', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const resolveMedia = useCallback(
    (id) => {
      const numId = Number(id);
      const cached = findCachedMedia(numId);
      if (cached) return cached;
      const fromCms = cmsMedia.find((m) => Number(m.id) === numId);
      if (fromCms) return fromCms;
      const fromWl = watchlist.find((w) => Number(w.id) === numId);
      if (fromWl) {
        return {
          id: fromWl.id,
          title: { romaji: fromWl.t },
          coverImage: { large: fromWl.c },
          genres: [],
          description: '',
        };
      }
      return null;
    },
    [cmsMedia, watchlist]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  }, []);

  const value = {
    user,
    isAdmin,
    signOut,
    watchlist,
    hasInWatchlist,
    toggleWatchlist,
    history,
    saveHistory,
    cms,
    cmsMedia,
    loadCms,
    resolveMedia,
    activeSeriesId,
    openSeries: (id) => setActiveSeriesId(Number(id)),
    closeSeries: () => setActiveSeriesId(null),
    authOpen,
    setAuthOpen,
    adminOpen,
    setAdminOpen,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
