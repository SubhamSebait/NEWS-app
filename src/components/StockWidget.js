import React, { useEffect, useRef } from "react";

if (typeof window !== "undefined") {
  const _orig = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    if (message === "Script error." && !source) return true;
    if (_orig) return _orig(message, source, lineno, colno, error);
  };
}

function getIndices(countryCode, localOnly = false) {
  const c    = (countryCode || "US").toUpperCase();
  const SP500 = { sym: "FOREXCOM:SPXUSD",  label: "S&P 500"      };
  const NAS   = { sym: "FOREXCOM:NSXUSD",  label: "NASDAQ 100"   };

  const map = {
    IN: [{ sym: "BSE:SENSEX",       label: "BSE Sensex"      }, { sym: "NSE:NIFTY50",       label: "Nifty 50"        }],
    US: [SP500,                                                   NAS,                                                   { sym: "FOREXCOM:DJI",      label: "Dow Jones"       }],
    GB: [{ sym: "TVC:UKX",          label: "FTSE 100"        }, SP500],
    DE: [{ sym: "FOREXCOM:DEU40",   label: "DAX 40"          }, SP500],
    FR: [{ sym: "EURONEXT:PX1",     label: "CAC 40"          }, SP500],
    JP: [{ sym: "TVC:NI225",        label: "Nikkei 225"      }, SP500],
    CN: [{ sym: "SSE:000001",       label: "Shanghai Comp"   }, SP500],
    HK: [{ sym: "TVC:HSI",          label: "Hang Seng"       }, SP500],
    AU: [{ sym: "ASX:XJO",          label: "ASX 200"         }, SP500],
    KR: [{ sym: "KRX:KOSPI",        label: "KOSPI"           }, SP500],
    BR: [{ sym: "BMFBOVESPA:IBOV",  label: "Bovespa"         }, SP500],
    CA: [{ sym: "TSX:OSPTSX",       label: "TSX Composite"   }, SP500],
    SG: [{ sym: "SGX:STI",          label: "STI"             }, SP500],
    EU: [{ sym: "FOREXCOM:EU50",    label: "Euro Stoxx 50"   }, SP500],
  };

  const indices = map[c] || [SP500, NAS];

  // localOnly = true → return only the first (local) index, strip S&P
  return localOnly ? [indices[0]] : indices;
}

function TVChart({ symbol, theme }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    const outer = document.createElement("div");
    outer.className = "tradingview-widget-container";
    outer.style.width  = "100%";
    outer.style.height = "280px";

    const inner = document.createElement("div");
    inner.className = "tradingview-widget-container__widget";
    outer.appendChild(inner);

    const script = document.createElement("script");
    script.type    = "text/javascript";
    script.src     = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
    script.async   = true;
    script.innerHTML = JSON.stringify({
      symbols:          [[symbol]],
      chartOnly:        false,
      width:            "100%",
      height:           "280",
      locale:           "en",
      colorTheme:       theme,
      autosize:         false,
      showVolume:       false,
      showMA:           false,
      hideDateRanges:   false,
      hideMarketStatus: false,
      hideSymbolLogo:   false,
      scalePosition:    "right",
      scaleMode:        "Normal",
      fontFamily:       "-apple-system, BlinkMacSystemFont, Trebuchet MS, Roboto, Ubuntu, sans-serif",
      fontSize:         "10",
      noTimeScale:      false,
      valuesTracking:   "1",
      changeMode:       "price-and-percent",
      chartType:        "area",
      lineWidth:        2,
      lineType:         0,
      dateRanges:       ["1d|1", "1m|30", "3m|60", "1y|1D", "5y|1W"],
    });

    outer.appendChild(script);
    containerRef.current.appendChild(outer);

    return () => { if (containerRef.current) containerRef.current.innerHTML = ""; };
  }, [symbol, theme]);

  return (
    <div className="stock-card" ref={containerRef} style={{ width: "100%", height: "280px" }} />
  );
}

// localOnly prop: true = only show the country's own index (no S&P companion)
export default function StockWidget({ country, mode, localOnly = false }) {
  const indices = getIndices(country, localOnly);
  const theme   = mode === "light" ? "light" : "dark";

  return (
    <div className="stock-widget">
      <div className="stock-widget-header">
        <span className="stock-widget-title">Markets</span>
        <span className="stock-widget-sub">Live indices · TradingView</span>
      </div>
      <div className="stock-grid">
        {indices.map(idx => (
          <TVChart key={idx.sym} symbol={idx.sym} theme={theme} />
        ))}
      </div>
    </div>
  );
}