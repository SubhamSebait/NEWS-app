import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import NewsItem from "./NewsItem";

export default function SearchResults({ mode = "dark", apiKey = "", country = "us" }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [nextPage, setNextPage] = useState(null);
  const [pageHistory, setPageHistory] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const searchTerm = queryParams.get("q");

  const fetchArticles = async (cursor = null, direction = 'next') => {
    if (!searchTerm) return;
    setLoading(true);
    setError(null);
    try {
      let url = `https://newsdata.io/api/1/latest?apikey=${apiKey}&q=${encodeURIComponent(searchTerm)}&language=en&size=9`;
      if (cursor) url += `&page=${cursor}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.status !== "success") throw new Error(data.message || "API error");

      const arts = (data.results || []).filter(a => a.title && a.title !== "[Removed]");
      setArticles(arts);
      setNextPage(data.nextPage || null);

      if (direction === 'next') {
        setPageHistory(prev => [...prev, cursor]);
        setCurrentPage(prev => cursor ? prev + 1 : 1);
      } else {
        setPageHistory(prev => { const h = [...prev]; h.pop(); return h; });
        setCurrentPage(prev => Math.max(1, prev - 1));
      }
    } catch (err) {
      setError("Could not load results. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageHistory([]);
    setCurrentPage(1);
    setNextPage(null);
    fetchArticles(null, 'init');
    document.title = `NEWS · "${searchTerm}"`;
  }, [searchTerm]);

  const canGoPrev = pageHistory.length > 1 || (pageHistory.length === 1 && pageHistory[0] !== null);

  const handlePrev = () => {
    const prevCursor = pageHistory.length >= 2 ? pageHistory[pageHistory.length - 2] : null;
    fetchArticles(prevCursor, 'prev');
  };

  return (
    <div className="news-container">
      <div className="search-header">
        <span className="category-badge">Search</span>
        <h1>Results for <em>"{searchTerm}"</em></h1>
        <div className="accent-divider" style={{ margin: "12px 0 0" }} />
      </div>

      {error && (
        <p style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>{error}</p>
      )}

      <div className="news-grid">
        {(loading ? Array.from({ length: 6 }) : articles).map((item, idx) => (
          <NewsItem
            key={item?.article_id || idx}
            loading={loading}
            title={item?.title}
            description={item?.description || ""}
            imageUrl={item?.image_url}
            newsUrl={item?.link}
            author={item?.creator?.[0] || item?.source_name || ""}
            source={item?.source_name}
            date={item?.pubDate}
            mode={mode}
          />
        ))}
      </div>

      {!loading && !error && (
        <div className="pagination-bar">
          <button className="page-btn" disabled={!canGoPrev} onClick={handlePrev}>
            ← Prev
          </button>
          <span className="page-info">Page {currentPage}</span>
          <button className="page-btn" disabled={!nextPage} onClick={() => fetchArticles(nextPage, 'next')}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}