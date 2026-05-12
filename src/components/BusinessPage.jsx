import React, { useState, useEffect, useRef } from "react";
import NewsItem from "./NewsItem";
import AISummaryWidget from "./AISummaryWidget";
import StockWidget from "./StockWidget";
import SentimentWidget from "./SentimentWidget";

export default function BusinessPage({ apiKey, country, mode }) {
  const [tab, setTab] = useState("national");

  // Separate article stores per tab so headlines never bleed across
  const [natArticles,  setNatArticles]  = useState([]);
  const [intlArticles, setIntlArticles] = useState([]);
  const [natLoading,   setNatLoading]   = useState(false);
  const [intlLoading,  setIntlLoading]  = useState(false);
  const [natError,     setNatError]     = useState(null);
  const [intlError,    setIntlError]    = useState(null);

  // Pagination per tab
  const [natPage,      setNatPage]      = useState({ next: null, history: [], current: 1 });
  const [intlPage,     setIntlPage]     = useState({ next: null, history: [], current: 1 });

  const natFetched  = useRef(false);
  const intlFetched = useRef(false);

  const intlCountry  = "us";
  const countryLabel = (country || "us").toUpperCase();

  useEffect(() => { document.title = "NEWS · Business"; }, []);

  // Fetch national on mount / country change
  useEffect(() => {
    natFetched.current = false;
    fetchTab("national", null, "init");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  // Fetch international lazily on first switch
  useEffect(() => {
    if (tab === "international" && !intlFetched.current) {
      intlFetched.current = true;
      fetchTab("international", null, "init");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const buildUrl = (tabName, cursor) => {
    const ctry = tabName === "national" ? country : intlCountry;
    let url = `https://newsdata.io/api/1/latest?apikey=${apiKey}&language=en&category=business&size=9`;
    if (ctry) url += `&country=${ctry}`;
    if (cursor) url += `&page=${cursor}`;
    return url;
  };

  const fetchTab = async (tabName, cursor = null, direction = "next") => {
    const setLoading = tabName === "national" ? setNatLoading : setIntlLoading;
    const setError   = tabName === "national" ? setNatError   : setIntlError;
    const setArts    = tabName === "national" ? setNatArticles : setIntlArticles;
    const setPage    = tabName === "national" ? setNatPage    : setIntlPage;

    setLoading(true); setError(null);
    try {
      const res  = await fetch(buildUrl(tabName, cursor));
      const data = await res.json();
      if (data.status !== "success") throw new Error(data.message || "API error");
      const arts = (data.results || []).filter(a => a.title && a.title !== "[Removed]");
      setArts(arts);
      setPage(prev => {
        if (direction === "next") {
          return { next: data.nextPage || null, history: [...prev.history, cursor], current: cursor ? prev.current + 1 : 1 };
        } else {
          const h = [...prev.history]; h.pop();
          return { next: data.nextPage || null, history: h, current: Math.max(1, prev.current - 1) };
        }
      });
    } catch (e) { setError("Could not load articles. Please try again."); }
    finally { setLoading(false); }
  };

  // Active tab data
  const articles = tab === "national" ? natArticles  : intlArticles;
  const loading  = tab === "national" ? natLoading   : intlLoading;
  const error    = tab === "national" ? natError     : intlError;
  const page     = tab === "national" ? natPage      : intlPage;

  const natHeadlines  = natArticles.map(a  => a.title).filter(Boolean);
  const intlHeadlines = intlArticles.map(a => a.title).filter(Boolean);

  const canGoPrev  = page.history.length > 1 || (page.history.length === 1 && page.history[0] !== null);
  const handlePrev = () => {
    const prevCursor = page.history.length >= 2 ? page.history[page.history.length - 2] : null;
    fetchTab(tab, prevCursor, "prev");
  };

  return (
    <div className="news-container">

      {/* Header + toggle */}
      <div className="page-header" style={{ alignItems: "center" }}>
        <div className="page-header-left">
          <span className="category-badge">Business</span>
          <h1><span>{tab === "national" ? countryLabel : "Global"}</span> Markets</h1>
        </div>
        <div className="sports-toggle">
          <button className={`sports-toggle-btn ${tab === "national"      ? "active" : ""}`} onClick={() => setTab("national")}>🏠 National</button>
          <button className={`sports-toggle-btn ${tab === "international" ? "active" : ""}`} onClick={() => setTab("international")}>🌐 International</button>
        </div>
      </div>

      {/* ── NATIONAL ─────────────────────────────────────────────── */}
      {tab === "national" && (
        <>
          <StockWidget country={country} mode={mode} localOnly={true} />
          {!natLoading && natHeadlines.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <AISummaryWidget key={`ai-nat-${country}`} headlines={natHeadlines} category="business" isNational={true} country={country} />
            </div>
          )}
          {/* Key includes first headline so it fully remounts with correct data */}
          <SentimentWidget key={`sent-nat-${country}-${natHeadlines[0] || ""}`} country={country} mode={mode} headlines={natHeadlines} />
        </>
      )}

      {/* ── INTERNATIONAL ────────────────────────────────────────── */}
      {tab === "international" && (
        <>
          <StockWidget country="us" mode={mode} />
          <div className="business-intl-label">
            <span>🌐</span>
            <span>Global Markets · US Indices · Open & Close Prediction</span>
          </div>
          {!intlLoading && intlHeadlines.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <AISummaryWidget key={`ai-intl-${country}`} headlines={intlHeadlines} category="business" isNational={false} country="us" />
            </div>
          )}
          <SentimentWidget key={`sent-intl-${intlHeadlines[0] || ""}`} country="us" mode={mode} headlines={intlHeadlines} />
        </>
      )}

      {error && <p style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>{error}</p>}

      {/* News grid */}
      <div className="news-grid">
        {loading
          ? Array.from({ length: 9 }).map((_, i) => <NewsItem key={i} loading={true} mode={mode} />)
          : articles.map((el, i) => (
              <NewsItem key={el.article_id || i} title={el.title} description={el.description ?? ""} imageUrl={el.image_url} newsUrl={el.link} author={el.creator?.[0] || el.source_name || ""} source={el.source_name} date={el.pubDate} loading={false} mode={mode} />
            ))}
      </div>

      {!loading && !error && (
        <div className="pagination-bar">
          <button className="page-btn" disabled={!canGoPrev} onClick={handlePrev}>← Prev</button>
          <span className="page-info">Page {page.current}</span>
          <button className="page-btn" disabled={!page.next} onClick={() => fetchTab(tab, page.next, "next")}>Next →</button>
        </div>
      )}
    </div>
  );
}