import React, { useState, useEffect, useRef } from "react";

const GROQ_KEY = process.env.REACT_APP_GROQ_KEY;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const INDICES = {
  in: [
    { name: "BSE Sensex", base: 79500 },
    { name: "Nifty 50",   base: 24100 },
  ],
  us: [
    { name: "S&P 500",  base: 5200 },
    { name: "NASDAQ",   base: 16300 },
    { name: "Dow Jones",base: 39000 },
  ],
  gb: [{ name: "FTSE 100", base: 8200 }],
  jp: [{ name: "Nikkei 225", base: 38500 }],
  de: [{ name: "DAX 40", base: 18000 }],
  cn: [{ name: "Shanghai Composite", base: 3100 }],
  au: [{ name: "ASX 200", base: 7700 }],
  fr: [{ name: "CAC 40", base: 8000 }],
  kr: [{ name: "KOSPI", base: 2700 }],
  br: [{ name: "Bovespa", base: 127000 }],
  ca: [{ name: "TSX", base: 21500 }],
  sg: [{ name: "STI", base: 3300 }],
};

const COUNTRY_NAMES = {
  in: "India", us: "United States", gb: "United Kingdom",
  jp: "Japan", de: "Germany", cn: "China", au: "Australia",
  fr: "France", kr: "South Korea", br: "Brazil", ca: "Canada", sg: "Singapore",
};

function ConfidenceBar({ value, direction }) {
  const color = direction === "rise" ? "#4caf7d" : direction === "fall" ? "#e05555" : "var(--text-dim)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0" }}>
      <span style={{ fontSize: 11, color: "var(--text-muted)", minWidth: 76 }}>Confidence</span>
      <div style={{ flex: 1, height: 5, borderRadius: 3, background: "var(--border)", overflow: "hidden" }}>
        <div style={{ width: `${value}%`, height: "100%", background: color, borderRadius: 3, transition: "width 0.7s ease" }} />
      </div>
      <span style={{ fontSize: 11, color: "var(--text-muted)", minWidth: 30, textAlign: "right" }}>{value}%</span>
    </div>
  );
}

function PriceLine({ label, value, change, color }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", fontFamily: "monospace" }}>
          {typeof value === "number" ? value.toLocaleString("en-IN", { maximumFractionDigits: 0 }) : value}
        </span>
        {change !== undefined && (
          <span style={{ fontSize: 11, color, marginLeft: 8 }}>
            {change > 0 ? "+" : ""}{change}%
          </span>
        )}
      </div>
    </div>
  );
}

export default function SentimentWidget({ country = "us", mode = "dark", headlines = [] }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const hasRun = useRef(false);

  const c = (country || "us").toLowerCase();
  const indexList = INDICES[c] || INDICES["us"];
  const countryName = COUNTRY_NAMES[c] || "Global";

  useEffect(() => {
    if (headlines.length > 0 && !hasRun.current) {
      hasRun.current = true;
      runAnalysis(headlines);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headlines]);

  async function runAnalysis(hdls) {
    const src = (hdls || headlines).filter(Boolean);
    if (!src.length) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const indexNames = indexList.map(i => i.name).join(", ");
    const basePrices = indexList.map(i => `${i.name}: ${i.base}`).join(", ");

    const prompt = `You are a senior Wall Street quantitative analyst with 20 years of experience. Analyze these news headlines and predict TOMORROW's market open and close prices for ${countryName}.

Current approximate base prices for reference: ${basePrices}

NEWS HEADLINES TO ANALYZE:
${src.slice(0, 20).map((h, i) => `${i + 1}. ${h}`).join("\n")}

KEY FACTORS TO CONSIDER IN YOUR ANALYSIS:
- Geopolitical events: wars, conflicts, sanctions, diplomatic tensions
- US/Trump policy news: tariffs, trade deals, executive orders, Fed statements
- Indian domestic news: RBI decisions, budget, corporate earnings, political events
- Global macro: inflation, interest rates, recession signals, oil prices
- Corporate news: earnings beats/misses, mergers, bankruptcies
- Market sentiment: fear/greed indicators, foreign institutional flows

Respond ONLY with a single valid JSON object. No markdown, no backticks, no extra text.

{
  "overall_sentiment": "bullish" or "bearish" or "neutral",
  "sentiment_score": integer between -100 and 100,
  "summary": "2 sentences on overall sentiment.",
  "key_factors": [
    { "factor": "factor name e.g. Trump Tariffs / War escalation / RBI policy", "impact": "positive" or "negative" or "neutral", "weight": "high" or "medium" or "low", "detail": "1 sentence explanation" }
  ],
  "headline_sentiments": [
    { "headline": "shortened to max 55 chars", "sentiment": "positive" or "negative" or "neutral", "category": "geopolitical" or "economic" or "corporate" or "policy" or "other" }
  ],
  "predictions": [
    {
      "index": "exact index name",
      "current_approx": number,
      "predicted_open": number,
      "predicted_close": number,
      "open_change_pct": number with 2 decimal places,
      "close_change_pct": number with 2 decimal places,
      "direction": "rise" or "fall" or "flat",
      "confidence": integer between 30 and 72,
      "reasoning": "2 sentences with specific price drivers.",
      "risk_factors": "1 sentence on what could invalidate this prediction."
    }
  ]
}

PRICING RULES:
- Use base prices as today's close: ${basePrices}
- open_change_pct: gap up/down from yesterday's close (typically -1.5% to +1.5%)
- close_change_pct: end of day change from today's close (typically -2% to +2%)
- predicted_open = current_approx * (1 + open_change_pct/100)
- predicted_close = current_approx * (1 + close_change_pct/100)
- War/major conflict = -1% to -2.5% move
- Trump tariff news = -0.5% to -1.5% for affected markets
- Strong earnings/GDP = +0.5% to +1.5%
- Rate cuts = +0.5% to +1%
- Make predictions for ALL indices: ${indexNames}
- Never exceed 72% confidence`;

    try {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${GROQ_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          temperature: 0.15,
          max_tokens: 2500,
          messages: [
            { role: "system", content: "You are a quantitative financial analyst. Respond ONLY with valid JSON. No markdown, no backticks, no preamble." },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData?.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);

      if (!parsed.overall_sentiment || !parsed.predictions?.length) {
        throw new Error("Unexpected response format");
      }

      setResult(parsed);
    } catch (e) {
      console.error("Sentiment error:", e);
      setError(`Analysis failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  const dirArrow = d => d === "rise" || d === "bullish" ? "↑" : d === "fall" || d === "bearish" ? "↓" : "→";
  const dirColor = d => d === "rise" || d === "bullish" ? "#4caf7d" : d === "fall" || d === "bearish" ? "#e05555" : "var(--text-muted)";
  const tagBg = s => s === "positive" ? "rgba(76,175,125,0.1)" : s === "negative" ? "rgba(224,85,85,0.1)" : "transparent";
  const tagColor = s => s === "positive" ? "#4caf7d" : s === "negative" ? "#e05555" : "var(--text-muted)";
  const tagBorder = s => s === "positive" ? "rgba(76,175,125,0.35)" : s === "negative" ? "rgba(224,85,85,0.35)" : "var(--border)";
  const impactIcon = w => w === "high" ? "●●●" : w === "medium" ? "●●○" : "●○○";
  const catColor = c => ({ geopolitical: "#e8a838", economic: "#5b9cf6", corporate: "#9b6dff", policy: "#f06292", other: "var(--text-muted)" })[c] || "var(--text-muted)";

  return (
    <div className="sentiment-widget">

      {/* Header */}
      <div className="sentiment-header">
        <div>
          <span className="stock-widget-title">Market Sentiment</span>
          <span className="stock-widget-sub" style={{ marginLeft: 10 }}>AI · Next-day open & close prediction</span>
        </div>
        <button
          className="sentiment-refresh-btn"
          onClick={() => { hasRun.current = true; runAnalysis(headlines); }}
          disabled={loading || !headlines.length}
        >
          {loading ? "Analysing…" : "↻ Refresh"}
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ paddingTop: 8 }}>
          {[50, 100, 70, 100, 100].map((w, i) => (
            <div key={i} className="sentiment-skeleton" style={{ width: `${w}%`, height: i === 0 ? 38 : i < 3 ? 13 : 96, marginBottom: i < 4 ? 12 : 0 }} />
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="sentiment-error-box">
          <span>⚠ {error}</span>
          <button className="sentiment-refresh-btn" style={{ marginTop: 10 }} onClick={() => { hasRun.current = true; runAnalysis(headlines); }}>Retry</button>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <>
          {/* Overall sentiment */}
          <div className="sentiment-overall">
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 34, fontWeight: 700, color: dirColor(result.overall_sentiment), fontFamily: "'Playfair Display', serif", letterSpacing: "-0.02em" }}>
                {dirArrow(result.overall_sentiment)} {result.overall_sentiment.charAt(0).toUpperCase() + result.overall_sentiment.slice(1)}
              </span>
              <span className={`sentiment-score-badge sentiment-score-badge--${result.overall_sentiment}`}>
                Score: {result.sentiment_score > 0 ? "+" : ""}{result.sentiment_score} / 100
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8, lineHeight: 1.7 }}>{result.summary}</p>
          </div>

          {/* Key factors driving the market */}
          {result.key_factors?.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <p style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Key Market Drivers</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {result.key_factors.map((f, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 12px", borderRadius: 8, background: "var(--card-bg, rgba(255,255,255,0.03))", border: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 10, color: tagColor(f.impact), marginTop: 2, minWidth: 28, letterSpacing: 1 }}>{impactIcon(f.weight)}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{f.factor}</span>
                        <span style={{ fontSize: 10, color: tagColor(f.impact), textTransform: "uppercase", letterSpacing: "0.05em" }}>{f.impact}</span>
                      </div>
                      <span style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.5 }}>{f.detail}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Per-index price predictions */}
          <div style={{ marginTop: 20 }}>
            <p style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Next-Day Price Predictions</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {result.predictions.map(p => {
                const openUp = p.open_change_pct >= 0;
                const closeUp = p.close_change_pct >= 0;
                return (
                  <div key={p.index} className="sentiment-prediction-card">
                    {/* Index header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>{p.index}</span>
                      <span className={`sentiment-dir-badge sentiment-dir-badge--${p.direction}`}>
                        {dirArrow(p.direction)} {p.direction.charAt(0).toUpperCase() + p.direction.slice(1)}
                      </span>
                    </div>

                    {/* Price table */}
                    <div style={{ background: "rgba(0,0,0,0.15)", borderRadius: 8, padding: "10px 14px", marginBottom: 10 }}>
                      <PriceLine
                        label="Today's Close (approx)"
                        value={p.current_approx}
                        color="var(--text-muted)"
                      />
                      <PriceLine
                        label="Predicted Open →"
                        value={p.predicted_open}
                        change={p.open_change_pct?.toFixed ? p.open_change_pct.toFixed(2) : p.open_change_pct}
                        color={openUp ? "#4caf7d" : "#e05555"}
                      />
                      <PriceLine
                        label="Predicted Close →"
                        value={p.predicted_close}
                        change={p.close_change_pct?.toFixed ? p.close_change_pct.toFixed(2) : p.close_change_pct}
                        color={closeUp ? "#4caf7d" : "#e05555"}
                      />
                    </div>

                    <ConfidenceBar value={p.confidence} direction={p.direction} />

                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8, lineHeight: 1.6 }}>{p.reasoning}</p>

                    {p.risk_factors && (
                      <div style={{ marginTop: 8, padding: "6px 10px", borderRadius: 6, background: "rgba(224,85,85,0.07)", border: "1px solid rgba(224,85,85,0.2)" }}>
                        <span style={{ fontSize: 10, color: "#e05555", textTransform: "uppercase", letterSpacing: "0.05em" }}>Risk · </span>
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{p.risk_factors}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Headline tags */}
          <div style={{ marginTop: 20 }}>
            <p style={{ fontSize: 10, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Headline Breakdown</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {result.headline_sentiments.map((h, i) => (
                <span key={i} style={{
                  fontSize: 11, padding: "4px 10px", borderRadius: 20,
                  border: `0.5px solid ${tagBorder(h.sentiment)}`,
                  background: tagBg(h.sentiment),
                  color: tagColor(h.sentiment),
                  lineHeight: 1.4,
                }}>
                  <span style={{ fontSize: 9, color: catColor(h.category), marginRight: 4, textTransform: "uppercase" }}>{h.category}</span>
                  {h.sentiment === "positive" ? "+" : h.sentiment === "negative" ? "−" : "~"}{" "}
                  {h.headline?.length > 55 ? h.headline.slice(0, 52) + "…" : h.headline}
                </span>
              ))}
            </div>
          </div>

          <p style={{ fontSize: 10, color: "var(--text-dim)", marginTop: 16, lineHeight: 1.5, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            For educational purposes only. Not financial advice. Prices are AI estimates based on news sentiment — actual markets depend on many factors including pre-market futures, FII/DII flows, and intraday events.
          </p>
        </>
      )}

      {!loading && !result && !error && (
        <p style={{ fontSize: 13, color: "var(--text-muted)", padding: "24px 0", textAlign: "center" }}>
          Waiting for headlines to load…
        </p>
      )}
    </div>
  );
}