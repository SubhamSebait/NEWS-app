import React, { useState, useEffect, useRef } from "react";

const GROQ_KEY = process.env.REACT_APP_GROQ_KEY;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const CATEGORY_CONTEXT = {
  top:           { label: "Top Headlines",   emoji: "📰", focus: "major breaking news, political developments, and top stories" },
  sports:        { label: "Sports",          emoji: "🏆", focus: "match results, player transfers, tournament standings, and sports controversies" },
  business:      { label: "Business",        emoji: "📈", focus: "markets, economy, corporate news, startups, and financial developments" },
  science:       { label: "Science",         emoji: "🔬", focus: "research breakthroughs, space exploration, climate, and scientific discoveries" },
  technology:    { label: "Technology",      emoji: "💻", focus: "AI, product launches, cybersecurity, Big Tech, and startup news" },
  health:        { label: "Health",          emoji: "🏥", focus: "medical breakthroughs, disease outbreaks, health policy, and wellness trends" },
  entertainment: { label: "Entertainment",   emoji: "🎬", focus: "movies, music, celebrity news, streaming, and pop culture" },
};

export default function AISummaryWidget({ headlines = [], category = "top", isNational = false, country = "" }) {
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const hasRun                = useRef(false);
  const prevKey               = useRef("");

  const ctx = CATEGORY_CONTEXT[category] || CATEGORY_CONTEXT["top"];
  const scope = isNational ? "National" : "International";

  useEffect(() => {
    const key = headlines.slice(0, 5).join("|");
    if (headlines.length > 0 && key !== prevKey.current) {
      prevKey.current = key;
      hasRun.current  = true;
      runAnalysis(headlines);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headlines]);

  async function runAnalysis(hdls) {
    const src = (hdls || []).filter(Boolean);
    if (!src.length) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const prompt = `You are a sharp news editor summarizing today's ${scope} ${ctx.label} news.
Focus on: ${ctx.focus}.

HEADLINES:
${src.slice(0, 12).map((h, i) => `${i + 1}. ${h}`).join("\n")}

Respond ONLY with a valid JSON object, no markdown, no backticks.

{
  "one_liner": "One punchy sentence (max 20 words) capturing the single biggest story right now.",
  "mood": "calm" or "tense" or "optimistic" or "alarming" or "mixed",
  "summary": "3 sentences covering the most important developments across these headlines.",
  "key_stories": [
    { "title": "max 6 word headline", "detail": "1 sentence", "tag": "Breaking" or "Developing" or "Analysis" or "Update" }
  ],
  "trending_topics": ["topic1", "topic2", "topic3"]
}

RULES:
- key_stories: pick the 3 most significant stories only
- trending_topics: single words or short phrases (e.g. "Gaza", "RBI Rate Cut", "AI Regulation")
- Be concise and journalistic, not verbose`;

    try {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${GROQ_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          temperature: 0.2,
          max_tokens: 900,
          messages: [
            { role: "system", content: "You are a news editor AI. Always respond with valid JSON only." },
            { role: "user",   content: prompt },
          ],
        }),
      });

      if (!res.ok) {
        const e = await res.json();
        throw new Error(e?.error?.message || `HTTP ${res.status}`);
      }

      const data   = await res.json();
      const raw    = data.choices?.[0]?.message?.content || "";
      const clean  = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);

      if (!parsed.summary) throw new Error("Bad response format");
      setResult(parsed);
    } catch (e) {
      setError(true); // silent — don't show error banner for summary widget
      console.error("AISummary error:", e);
    } finally {
      setLoading(false);
    }
  }

  const moodColor = {
    calm:       "#5b9cf6",
    tense:      "#e05555",
    optimistic: "#4caf7d",
    alarming:   "#e8a838",
    mixed:      "#9b6dff",
  };

  const tagColor = {
    Breaking:   { bg: "rgba(224,85,85,0.15)",   border: "rgba(224,85,85,0.4)",   text: "#e05555"  },
    Developing: { bg: "rgba(232,168,56,0.12)",  border: "rgba(232,168,56,0.4)",  text: "#e8a838"  },
    Analysis:   { bg: "rgba(91,156,246,0.12)",  border: "rgba(91,156,246,0.4)",  text: "#5b9cf6"  },
    Update:     { bg: "rgba(76,175,125,0.12)",  border: "rgba(76,175,125,0.4)",  text: "#4caf7d"  },
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="ai-summary-widget">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div className="sentiment-skeleton" style={{ width: 28, height: 28, borderRadius: "50%" }} />
          <div className="sentiment-skeleton" style={{ width: 160, height: 14, borderRadius: 4 }} />
          <div className="sentiment-skeleton" style={{ width: 60, height: 20, borderRadius: 10, marginLeft: "auto" }} />
        </div>
        <div className="sentiment-skeleton" style={{ width: "90%", height: 13, borderRadius: 4, marginBottom: 8 }} />
        <div className="sentiment-skeleton" style={{ width: "100%", height: 13, borderRadius: 4, marginBottom: 8 }} />
        <div className="sentiment-skeleton" style={{ width: "70%", height: 13, borderRadius: 4, marginBottom: 16 }} />
        <div style={{ display: "flex", gap: 10 }}>
          {[1,2,3].map(i => <div key={i} className="sentiment-skeleton" style={{ flex: 1, height: 72, borderRadius: 8 }} />)}
        </div>
      </div>
    );
  }

  // Silent fail — don't break layout
  if (!result || error) return null;

  const mood = result.mood || "mixed";
  const mc   = moodColor[mood] || "#9b6dff";

  return (
    <div className="ai-summary-widget">

      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 20 }}>{ctx.emoji}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", letterSpacing: "0.01em" }}>
          AI Briefing · {scope} {ctx.label}
        </span>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          {/* Mood badge */}
          <span style={{
            fontSize: 11, padding: "3px 10px", borderRadius: 20, fontWeight: 600,
            background: `${mc}18`, border: `1px solid ${mc}55`, color: mc,
            textTransform: "capitalize", letterSpacing: "0.04em",
          }}>
            {mood}
          </span>
          {/* Refresh */}
          <button
            onClick={() => runAnalysis(headlines)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: 14, padding: "2px 6px" }}
            title="Refresh summary"
          >↻</button>
        </div>
      </div>

      {/* One-liner */}
      <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", lineHeight: 1.5, marginBottom: 8, fontFamily: "'Playfair Display', serif" }}>
        {result.one_liner}
      </p>

      {/* Summary paragraph */}
      <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.75, marginBottom: 16 }}>
        {result.summary}
      </p>

      {/* Key stories */}
      {result.key_stories?.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 14 }}>
          {result.key_stories.map((s, i) => {
            const tc = tagColor[s.tag] || tagColor["Update"];
            return (
              <div key={i} style={{
                padding: "10px 12px", borderRadius: 8,
                background: "var(--card-bg, rgba(255,255,255,0.03))",
                border: "1px solid var(--border)",
              }}>
                <div style={{ marginBottom: 5 }}>
                  <span style={{
                    fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
                    padding: "2px 7px", borderRadius: 4,
                    background: tc.bg, border: `1px solid ${tc.border}`, color: tc.text,
                  }}>{s.tag}</span>
                </div>
                <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 4, lineHeight: 1.4 }}>{s.title}</p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.5 }}>{s.detail}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Trending topics */}
      {result.trending_topics?.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Trending</span>
          {result.trending_topics.map((t, i) => (
            <span key={i} style={{
              fontSize: 11, padding: "3px 10px", borderRadius: 20,
              background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)",
              color: "var(--text-muted)",
            }}>
              # {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}