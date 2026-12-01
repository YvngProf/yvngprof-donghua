
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const TEST_ONLY = true;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function detectEpisode(title: string): number | null {
  const patterns = [
    /\bepisode\s*[-:#]?\s*(\d+)/i,
    /\bep\.?\s*[-:#]?\s*(\d+)/i,
    /第\s*(\d+)\s*[话話集]/,
    /\b(\d+)\s*集\b/,
  ];

  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match) return Number(match[1]);
  }

  return null;
}

function titleSimilarity(series: string, video: string): number {
  const a = normalize(series).split(" ").filter(x => x.length > 1);
  const b = normalize(video).split(" ");
  if (!a.length) return 0;

  const matched = a.filter(word => b.includes(word)).length;
  return Math.round((matched / a.length) * 100) / 100;
}

function isPromotional(title: string): boolean {
  const blocked = [
    "trailer", "teaser", "preview", "opening",
    "ending", "op full", "ed full", "ost",
    "soundtrack", "recap", "reaction", "review",
    "amv", "music video", "shorts", "pv",
    "预告", "先行", "片头", "片尾", "主题曲",
    "宣传片", "预览",
  ];

  const text = normalize(title);

  return blocked.some(word =>
    text.includes(normalize(word))
  );
}

function confidenceScore(
  episodeMatches: boolean,
  similarity: number,
  promotional: boolean,
  embeddable: boolean,
): number {
  let score = 0;

  if (episodeMatches) score += 55;
  score += Math.round(similarity * 35);
  if (!promotional) score += 10;
  if (embeddable) score += 5;

  return Math.min(score, 100);
}

function confidenceLabel(score: number): string {
  if (score >= 85) return "HIGH";
  if (score >= 60) return "MEDIUM";
  return "LOW";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ success: false, error: "POST required" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const youtubeKey = Deno.env.get("YOUTUBE_API_KEY");

    if (!supabaseUrl || !serviceKey || !youtubeKey) {
      throw new Error("A required Supabase or YouTube secret is missing");
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: episodes, error } = await supabase
      .from("episodes")
      .select("id, series_id, number")
      .eq("availability_status", "pending")
      .order("id", { ascending: false })
      .limit(5);

    if (error) throw error;

    const results = [];

    for (const episode of episodes || []) {
      const { data: series, error: seriesError } = await supabase
        .from("series")
        .select("title")
        .eq("id", episode.series_id)
        .single();

      if (seriesError || !series) continue;

      const seriesTitle = series.title;
      const episodeNumber = episode.number;

      const queries = [
        `"${seriesTitle}" "episode ${episodeNumber}"`,
        `"${seriesTitle}" "EP${episodeNumber}"`,
        `"${seriesTitle}" 第${episodeNumber}话`,
      ];

      const found = new Map<string, any>();

      for (const query of queries) {
        const searchUrl = new URL(
          "https://www.googleapis.com/youtube/v3/search",
        );

        searchUrl.searchParams.set("part", "snippet");
        searchUrl.searchParams.set("q", query);
        searchUrl.searchParams.set("type", "video");
        searchUrl.searchParams.set("maxResults", "5");
        searchUrl.searchParams.set("videoEmbeddable", "true");
        searchUrl.searchParams.set("key", youtubeKey);

        const searchResponse = await fetch(searchUrl);

        if (!searchResponse.ok) {
          throw new Error(`YouTube search failed: ${searchResponse.status}`);
        }

        const searchData = await searchResponse.json();

        for (const item of searchData.items || []) {
          const videoId = item.id?.videoId;
          if (videoId) found.set(videoId, item);
        }
      }

      const ids = [...found.keys()];
      let videoDetails: any[] = [];

      if (ids.length) {
        const detailsUrl = new URL(
          "https://www.googleapis.com/youtube/v3/videos",
        );

        detailsUrl.searchParams.set("part", "snippet,status");
        detailsUrl.searchParams.set("id", ids.join(","));
        detailsUrl.searchParams.set("key", youtubeKey);

        const detailsResponse = await fetch(detailsUrl);

        if (!detailsResponse.ok) {
          throw new Error(`YouTube details failed: ${detailsResponse.status}`);
        }

        const detailsData = await detailsResponse.json();
        videoDetails = detailsData.items || [];
      }

      const candidates = videoDetails.map(video => {
        const title = video.snippet?.title || "";
        const channel = video.snippet?.channelTitle || "";
        const detectedEpisode = detectEpisode(title);
        const episodeMatches = detectedEpisode === episodeNumber;
        const similarity = titleSimilarity(seriesTitle, title);
        const promotional = isPromotional(title);
        const embeddable = video.status?.embeddable === true;
        const isPublic = video.status?.privacyStatus === "public";

        const score = confidenceScore(
          episodeMatches,
          similarity,
          promotional,
          embeddable,
        );

        const eligibleForReview =
          episodeMatches &&
          similarity >= 0.5 &&
          !promotional &&
          embeddable &&
          isPublic;

        return {
          videoId: video.id,
          title,
          channel,
          publishedAt: video.snippet?.publishedAt,
          watchUrl: `https://www.youtube.com/watch?v=${video.id}`,
          embedUrl: `https://www.youtube.com/embed/${video.id}`,
          embeddable,
          detectedEpisode,
          episodeNumberMatches: episodeMatches,
          seriesTitleSimilarity: similarity,
          promotional,
          public: isPublic,
          confidenceScore: score,
          confidence: confidenceLabel(score),
          eligibleForReview,
          requiresManualReview: true,
        };
      });

      candidates.sort(
        (a, b) => b.confidenceScore - a.confidenceScore,
      );

      results.push({
        episodeId: episode.id,
        series: seriesTitle,
        episode: episodeNumber,
        queries,
        candidates,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        mode: TEST_ONLY ? "TEST_ONLY" : "DISABLED",
        databaseModified: false,
        publishingEnabled: false,
        episodesChecked: results.length,
        results,
      }, null, 2),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );

  } catch (error) {
    console.error("Discovery error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        mode: "TEST_ONLY",
        error: error instanceof Error
          ? error.message
          : "Unexpected discovery error",
        databaseModified: false,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});
