import React, { Component } from "react";

const FALLBACK_IMG =
  "https://s.france24.com/media/display/e6279b3c-db08-11ee-b7f5-005056bf30b7/w:1280/p:16x9/news_en_1920x1080.jpg";

export class NewsItem extends Component {
  render() {
    const { title, description, imageUrl, newsUrl, author, source, date, loading } = this.props;

    if (loading) {
      return (
        <div className="news-card">
          <div className="skeleton skeleton-img" />
          <div className="news-card-body">
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-title-2" />
            <div style={{ marginTop: 10 }}>
              <div className="skeleton skeleton-text" style={{ width: "95%" }} />
              <div className="skeleton skeleton-text" style={{ width: "75%" }} />
            </div>
            <div className="skeleton skeleton-btn" />
          </div>
        </div>
      );
    }

    // newsdata pubDate format: "2026-03-27 08:14:00"
    const formattedDate = date
      ? new Date(date.replace(" ", "T") + "Z").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "";

    // Display source name prominently; author as secondary
    const byline = source || author || "Unknown";

    return (
      <div className="news-card">
        <div className="news-card-img-wrap">
          <img
            src={imageUrl || FALLBACK_IMG}
            alt={title || "news"}
            onError={(e) => { e.target.src = FALLBACK_IMG; }}
          />
        </div>
        <div className="news-card-body">
          <h5 className="news-card-title">{title}</h5>
          {description && <p className="news-card-desc">{description}</p>}
          <div className="news-card-footer">
            <div>
              <div className="news-card-meta news-card-source">{byline}</div>
              <div className="news-card-meta">{formattedDate}</div>
            </div>
            <a href={newsUrl} target="_blank" rel="noreferrer" className="read-more-btn">
              Read →
            </a>
          </div>
        </div>
      </div>
    );
  }
}

export default NewsItem;