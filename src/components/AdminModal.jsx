import { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Upload } from 'lucide-react';
import { cleanSynopsis, fetchAniList, getMediaTitle } from '../lib/anilist';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function AdminModal() {
  const { adminOpen, setAdminOpen, isAdmin, cms, loadCms } = useApp();

  const [seriesSearch, setSeriesSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchMsg, setSearchMsg] = useState('');

  const [selectedSeriesId, setSelectedSeriesId] = useState('');
  const [epNumber, setEpNumber] = useState('');
  const [epTitle, setEpTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [quality, setQuality] = useState('HD');
  const [statusMsg, setStatusMsg] = useState('Only post videos you own or are licensed to show.');

  useEffect(() => {
    if (!adminOpen) return;
    if (cms.series.length && !selectedSeriesId) {
      setSelectedSeriesId(String(cms.series[0].id));
    }
  }, [adminOpen, cms.series, selectedSeriesId]);

  useEffect(() => {
    if (!selectedSeriesId) return;
    const nums = cms.eps
      .filter((e) => Number(e.series_id) === Number(selectedSeriesId))
      .map((e) => Number(e.number));
    setEpNumber(String(nums.length ? Math.max(...nums) + 1 : 1));
  }, [selectedSeriesId, cms.eps]);

  useEffect(() => {
    const q = seriesSearch.trim();
    if (!q) {
      setSearchResults([]);
      setSearchMsg('');
      return;
    }
    const timer = setTimeout(() => {
      fetchAniList({ p: 1, s: ['SEARCH_MATCH'], q })
        .then((d) => {
          const list = d.media.slice(0, 6);
          setSearchResults(list);
          setSearchMsg(list.length ? '' : 'No match.');
        })
        .catch(() => {
          setSearchResults([]);
          setSearchMsg('Search failed. Try again.');
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [seriesSearch]);

  const handleAddSeries = async (m) => {
    if (!supabase) return;
    const n = m.nextAiringEpisode;
    const d = n ? new Date(n.airingAt * 1000) : null;
    const { error } = await supabase.from('series').upsert({
      id: m.id,
      title: getMediaTitle(m),
      cover: m.coverImage?.large,
      banner: m.bannerImage || null,
      synopsis: cleanSynopsis(m.description),
      genres: m.genres || [],
      air_day: d ? (d.getDay() + 6) % 7 : null,
      air_time: d ? d.toTimeString().slice(0, 5) : null,
    });
    setStatusMsg(
      error
        ? error.message
        : `${getMediaTitle(m)} added. Pick it below to publish an episode.`
    );
    await loadCms();
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    const u = videoUrl.trim();
    const sid = Number(selectedSeriesId);
    const num = Number(epNumber);

    if (!isAdmin) {
      setStatusMsg('You do not have permission to publish episodes.');
      return;
    }
    if (!/^https:\/\//.test(u)) {
      setStatusMsg('The video link must start with https://');
      return;
    }
    if (!sid) {
      setStatusMsg('Add a series first.');
      return;
    }
    if (!Number.isFinite(num) || num < 1) {
      setStatusMsg('Enter a valid episode number.');
      return;
    }

    setStatusMsg('Publishing episode...');
    try {
      const { data: episode, error } = await supabase
        .from('episodes')
        .insert({
          series_id: sid,
          number: num,
          title: epTitle.trim() || null,
          video_url: u,
          quality,
        })
        .select()
        .single();

      if (error) {
        setStatusMsg(error.message);
        return;
      }

      const { error: srcError } = await supabase.from('episode_sources').insert({
        episode_id: episode.id,
        provider: 'Manual',
        source_page_url: u,
        embed_url: u,
        quality,
        status: 'available',
        is_default: true,
      });

      setStatusMsg(
        srcError
          ? `Episode published, but player-source registration failed: ${srcError.message}`
          : 'Episode and default player source published successfully.'
      );
      setVideoUrl('');
      setEpTitle('');
      await loadCms();
    } catch (err) {
      setStatusMsg(`Publishing failed: ${err.message}`);
    }
  };

  const handleDeleteEpisode = async (epId) => {
    if (!supabase) return;
    await supabase.from('episodes').delete().eq('id', epId);
    await loadCms();
  };

  return (
    <Dialog open={adminOpen} onOpenChange={setAdminOpen}>
      <DialogContent className="grid gap-3">
        <DialogTitle>Admin</DialogTitle>

        <b className="text-sm font-bold">1. Add a series</b>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
          <Input
            type="search"
            value={seriesSearch}
            onChange={(e) => setSeriesSearch(e.target.value)}
            placeholder="Search a series to add"
            className="bg-[var(--bg)] pl-9"
          />
        </div>

        {(searchResults.length > 0 || searchMsg) && (
          <div className="space-y-1.5">
            {searchResults.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--line)] px-3 py-2 text-sm"
              >
                <span className="truncate">{getMediaTitle(m)}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => handleAddSeries(m)}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </Button>
              </div>
            ))}
            {searchMsg && <div className="text-sm text-[var(--mute)]">{searchMsg}</div>}
          </div>
        )}

        <b className="text-sm font-bold">2. Publish an episode</b>
        <form onSubmit={handlePublish} className="grid gap-2.5">
          <Select value={selectedSeriesId} onValueChange={setSelectedSeriesId}>
            <SelectTrigger className="bg-[var(--bg)]">
              <SelectValue placeholder="Add a series first" />
            </SelectTrigger>
            <SelectContent>
              {cms.series.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            type="number"
            min="1"
            placeholder="Episode number"
            required
            value={epNumber}
            onChange={(e) => setEpNumber(e.target.value)}
            className="bg-[var(--bg)]"
          />

          <Input
            type="text"
            placeholder="Episode title (optional)"
            value={epTitle}
            onChange={(e) => setEpTitle(e.target.value)}
            className="bg-[var(--bg)]"
          />

          <Input
            type="url"
            placeholder="Video link (YouTube, Vimeo, Dailymotion, or direct .mp4)"
            required
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            className="bg-[var(--bg)]"
          />

          <Select value={quality} onValueChange={setQuality}>
            <SelectTrigger className="bg-[var(--bg)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HD">HD</SelectItem>
              <SelectItem value="4K">4K</SelectItem>
              <SelectItem value="1080p">1080p</SelectItem>
            </SelectContent>
          </Select>

          <Button type="submit">
            <Upload className="h-4 w-4" />
            <span>Publish episode</span>
          </Button>

          <div className="min-h-[20px] text-sm text-[var(--mute)]" role="status">
            {statusMsg}
          </div>
        </form>

        <b className="text-sm font-bold">Recent episodes</b>
        <div className="space-y-1.5">
          {cms.eps.length ? (
            cms.eps.slice(0, 10).map((ep) => {
              const s = cms.series.find((x) => x.id === ep.series_id);
              return (
                <div
                  key={ep.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--line)] px-3 py-2 text-sm"
                >
                  <span className="truncate">
                    {s ? s.title : ep.series_id} · EP {ep.number}
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteEpisode(ep.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </Button>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-[var(--mute)]">No episodes yet.</div>
          )}
        </div>

        <Button type="button" variant="outline" onClick={() => setAdminOpen(false)}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
