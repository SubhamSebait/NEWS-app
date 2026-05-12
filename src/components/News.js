import React, { Component } from "react";
import NewsItem from "./NewsItem";
import WeatherWidget from "./WeatherWidget";
import StockWidget from "./StockWidget";
import SentimentWidget from "./SentimentWidget";
import AISummaryWidget from "./AISummaryWidget";
import PropTypes from "prop-types";

const CATEGORY_LABELS = {
  top:           "Top Headlines",
  sports:        "Sports",
  business:      "Business",
  science:       "Science",
  technology:    "Technology",
  health:        "Health",
  entertainment: "Entertainment",
};

export class News extends Component {
  static defaultProps = {
    pageSize: 9,
    category: "top",
    country: "",
    mode: "dark",
    apiKey: "",
    isNational: false,
  };

  static propTypes = {
    pageSize: PropTypes.number,
    category: PropTypes.string,
    country: PropTypes.string,
    mode: PropTypes.string,
    apiKey: PropTypes.string,
    isNational: PropTypes.bool,
  };

  constructor(props) {
    super(props);
    this.state = {
      articles: [],
      loading: false,
      error: null,
      nextPage: null,
      pageHistory: [],
      currentPage: 1,
      totalResults: 0,
    };
    this.updateTitle(props);
  }

  updateTitle(props) {
    if (props.isNational) {
      document.title = `NEWS · National`;
    } else {
      const label = props.category === "top"
        ? "International"
        : (CATEGORY_LABELS[props.category] || props.category);
      document.title = `NEWS · ${label}`;
    }
  }

  buildUrl(cursor = null) {
    const { apiKey, country, category, pageSize, isNational } = this.props;
    let url = `https://newsdata.io/api/1/latest?apikey=${apiKey}&language=en&category=${category}&size=${pageSize}`;
    if (isNational && country) {
      url += `&country=${country}`;
    } else if (!isNational && category !== "top") {
      if (country) url += `&country=${country}`;
    }
    if (cursor) url += `&page=${cursor}`;
    return url;
  }

  async fetchArticles(cursor = null, direction = "next") {
    this.setState({ loading: true, error: null });
    try {
      const res  = await fetch(this.buildUrl(cursor));
      const data = await res.json();

      if (data.status !== "success") throw new Error(data.message || "API error");

      const articles = (data.results || []).filter(
        a => a.title && a.title !== "[Removed]"
      );

      this.setState(prev => {
        let pageHistory = [...prev.pageHistory];
        let currentPage = prev.currentPage;

        if (direction === "next") {
          pageHistory.push(cursor);
          currentPage = prev.currentPage + (cursor ? 1 : 0);
        } else if (direction === "prev") {
          pageHistory.pop();
          currentPage = Math.max(1, prev.currentPage - 1);
        }

        return {
          articles,
          nextPage: data.nextPage || null,
          totalResults: data.totalResults || 0,
          loading: false,
          pageHistory,
          currentPage,
        };
      });
    } catch (err) {
      this.setState({ error: "Could not load articles. Please try again.", loading: false });
    }
  }

  componentDidMount() {
    this.fetchArticles(null, "init");
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.country    !== this.props.country  ||
      prevProps.category   !== this.props.category ||
      prevProps.isNational !== this.props.isNational
    ) {
      this.updateTitle(this.props);
      this.setState({ pageHistory: [], currentPage: 1, nextPage: null }, () => {
        this.fetchArticles(null, "init");
      });
    }
  }

  handleNext = () => {
    if (this.state.nextPage) this.fetchArticles(this.state.nextPage, "next");
  };

  handlePrev = () => {
    const { pageHistory } = this.state;
    const prevCursor = pageHistory.length >= 2 ? pageHistory[pageHistory.length - 2] : null;
    this.fetchArticles(prevCursor, "prev");
  };

  render() {
    const { category, mode, isNational, country } = this.props;
    const { loading, articles, error, nextPage, pageHistory, currentPage } = this.state;

    let badge, headingLabel;
    if (isNational) {
      badge = "National";
      headingLabel = "National";
    } else if (category === "top") {
      badge        = country === "us" ? "United States" : "World";
      headingLabel = country === "us" ? "US" : "World";
    } else {
      badge        = CATEGORY_LABELS[category] || category;
      headingLabel = badge;
    }

    const canGoPrev = pageHistory.length > 1 || (pageHistory.length === 1 && pageHistory[0] !== null);

    const headlines = articles.map(a => a.title).filter(Boolean);
    const businessHeadlines = category === "business" ? headlines : [];

    return (
      <div className="news-container">
        <div className="page-header">
          <div className="page-header-left">
            <span className="category-badge">{badge}</span>
            <h1><span>{headingLabel}</span> Headlines</h1>
          </div>
        </div>

        {/* Weather — national only */}
        {isNational && <WeatherWidget />}

        {/* AI Summary — every category, shown once articles load */}
        {!loading && articles.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <AISummaryWidget
              headlines={headlines}
              category={category}
              isNational={isNational}
              country={country}
            />
          </div>
        )}

        {/* Business-only widgets */}
        {category === "business" && (
          <>
            <StockWidget country={country || "US"} mode={mode} />
            <SentimentWidget
              country={country || "us"}
              mode={mode}
              headlines={businessHeadlines}
            />
          </>
        )}

        {error && (
          <p style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
            {error}
          </p>
        )}

        <div className="news-grid">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <NewsItem key={i} loading={true} mode={mode} />
              ))
            : articles.map((el, i) => (
                <NewsItem
                  key={el.article_id || i}
                  title={el.title}
                  description={el.description ?? ""}
                  imageUrl={el.image_url}
                  newsUrl={el.link}
                  author={el.creator?.[0] || el.source_name || ""}
                  source={el.source_name}
                  date={el.pubDate}
                  loading={false}
                  mode={mode}
                />
              ))}
        </div>

        {!loading && !error && (
          <div className="pagination-bar">
            <button className="page-btn" disabled={!canGoPrev} onClick={this.handlePrev}>
              ← Prev
            </button>
            <span className="page-info">Page {currentPage}</span>
            <button className="page-btn" disabled={!nextPage} onClick={this.handleNext}>
              Next →
            </button>
          </div>
        )}
      </div>
    );
  }
}

export default News;