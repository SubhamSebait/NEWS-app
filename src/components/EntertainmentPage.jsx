import React, { useState, useEffect } from "react";
import NewsItem from "./NewsItem";
import AISummaryWidget from "./AISummaryWidget";

export default function EntertainmentPage({ apiKey, country, mode }) {
  const [tab, setTab]             = useState("national");
  const [articles, setArticles]   = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [nextPage, setNextPage]   = useState(null);
  const [pageHistory, setPageHistory] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const intlCountry   = country !== "us" ? "us" : "";
  const activeCountry = tab === "national" ? country : intlCountry;
  const countryLabel  = (country || "us").toUpperCase();

  useEffect(() => { document.title = "NEWS · Entertainment"; }, []);

  useEffect(() => {
    setPageHistory([]); setCurrentPage(1); setNextPage(null); setArticles([]);
    fetchArticles(null, "init", activeCountry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, country]);

  const buildUrl = (cursor, ctry) => {
    let url = `https://newsdata.io/api/1/latest?apikey=${apiKey}&language=en&category=entertainment&size=9`;
    if (ctry) url += `&country=${ctry}`;
    if (cursor) url += `&page=${cursor}`;
    return url;
  };

  const fetchArticles = async (cursor = null, direction = "next", ctry = activeCountry) => {
    setLoading(true); setError(null);
    try {
      const res  = await fetch(buildUrl(cursor, ctry));
      const data = await res.json();
      if (data.status !== "success") throw new Error(data.message || "API error");
      const arts = (data.results || []).filter(a => a.title && a.title !== "[Removed]");
      setArticles(arts);
      setNextPage(data.nextPage || null);
      if (direction === "next") {
        setPageHistory(prev => [...prev, cursor]);
        setCurrentPage(prev => cursor ? prev + 1 : 1);
      } else {
        setPageHistory(prev => { const h = [...prev]; h.pop(); return h; });
        setCurrentPage(prev => Math.max(1, prev - 1));
      }
    } catch (e) { setError("Could not load articles. Please try again."); }
    finally { setLoading(false); }
  };

  const canGoPrev  = pageHistory.length > 1 || (pageHistory.length === 1 && pageHistory[0] !== null);
  const handlePrev = () => {
    const prevCursor = pageHistory.length >= 2 ? pageHistory[pageHistory.length - 2] : null;
    fetchArticles(prevCursor, "prev");
  };

  return (
    <div className="news-container">
      <div className="page-header" style={{ alignItems: "center" }}>
        <div className="page-header-left">
          <span className="category-badge">Entertainment</span>
          <h1><span>{tab === "national" ? countryLabel : "World"}</span> Entertainment</h1>
        </div>
        <div className="sports-toggle">
          <button className={`sports-toggle-btn ${tab === "national" ? "active" : ""}`} onClick={() => setTab("national")}>🏠 National</button>
          <button className={`sports-toggle-btn ${tab === "international" ? "active" : ""}`} onClick={() => setTab("international")}>🌐 International</button>
        </div>
      </div>

      {!loading && articles.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <AISummaryWidget key={`${tab}-${country}`} headlines={articles.map(a => a.title).filter(Boolean)} category="entertainment" isNational={tab === "national"} country={activeCountry} />
        </div>
      )}

      {error && <p style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>{error}</p>}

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
          <span className="page-info">Page {currentPage}</span>
          <button className="page-btn" disabled={!nextPage} onClick={() => fetchArticles(nextPage, "next")}>Next →</button>
        </div>
      )}
    </div>
  );
}