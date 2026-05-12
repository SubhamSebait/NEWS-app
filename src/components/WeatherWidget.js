import React, { useEffect, useState } from "react";

const WEATHER_KEY = "011ef0889973435d853103752250607";

export default function WeatherWidget() {
  const [weather, setWeather] = useState(null);
  const [aqi, setAqi] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = (lat, lon) => {
      // aqi=yes fetches air quality in the same call
      fetch(`https://api.weatherapi.com/v1/current.json?key=${WEATHER_KEY}&q=${lat},${lon}&aqi=yes`)
        .then(r => r.json())
        .then(data => {
          if (data.error) throw new Error(data.error.message);
          setWeather(data);
          // us-epa-index: 1=Good 2=Moderate 3=Unhealthy for Sensitive 4=Unhealthy 5=Very Unhealthy 6=Hazardous
          const aqiIndex = data.current?.air_quality?.["us-epa-index"];
          const pm25 = data.current?.air_quality?.pm2_5;
          if (aqiIndex != null) setAqi({ index: aqiIndex, pm25: Math.round(pm25 ?? 0) });
          setLoading(false);
        })
        .catch(() => setLoading(false));
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        ()    => fetchWeather(19.07, 72.87),
        { timeout: 6000 }
      );
    } else {
      fetchWeather(19.07, 72.87);
    }
  }, []);

  if (loading) {
    return (
      <div className="weather-banner weather-banner-loading">
        <div className="skeleton" style={{ width: "30%", height: 16, borderRadius: 4 }} />
        <div className="skeleton" style={{ width: "15%", height: 40, borderRadius: 4 }} />
        <div className="skeleton" style={{ width: "40%", height: 13, borderRadius: 4 }} />
      </div>
    );
  }

  if (!weather) return null;

  const { location, current } = weather;
  const iconUrl = `https:${current.condition.icon}`;
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const AQI_LABELS = ["", "Good", "Moderate", "Unhealthy*", "Unhealthy", "Very Unhealthy", "Hazardous"];
  const AQI_COLORS = ["", "#4caf7d", "#e8c46a", "#ff9800", "#f44336", "#9c27b0", "#7b0000"];
  const aqiLabel = aqi ? AQI_LABELS[aqi.index] || "—" : null;
  const aqiColor = aqi ? AQI_COLORS[aqi.index] || "var(--text-muted)" : null;

  return (
    <div className="weather-banner">
      {/* Left: date + location */}
      <div className="wb-left">
        <div className="wb-date">{dateStr}</div>
        <div className="wb-location">📍 {location.name}, {location.region}</div>
      </div>

      {/* Center: icon + temp + condition */}
      <div className="wb-center">
        <img src={iconUrl} alt={current.condition.text} className="wb-icon" />
        <span className="wb-temp">{Math.round(current.temp_c)}°C</span>
        <span className="wb-condition">{current.condition.text}</span>
      </div>

      {/* Right: stats */}
      <div className="wb-right">
        <div className="wb-detail">
          <span className="wb-detail-label">Feels like</span>
          <span className="wb-detail-val">{Math.round(current.feelslike_c)}°C</span>
        </div>
        <div className="wb-divider" />
        <div className="wb-detail">
          <span className="wb-detail-label">Humidity</span>
          <span className="wb-detail-val">{current.humidity}%</span>
        </div>
        <div className="wb-divider" />
        <div className="wb-detail">
          <span className="wb-detail-label">Wind</span>
          <span className="wb-detail-val">{current.wind_kph} km/h</span>
        </div>
        <div className="wb-divider" />
        <div className="wb-detail">
          <span className="wb-detail-label">UV</span>
          <span className="wb-detail-val">{current.uv}</span>
        </div>
        {aqi && (
          <>
            <div className="wb-divider" />
            <div className="wb-detail">
              <span className="wb-detail-label">AQI</span>
              <span className="wb-detail-val" style={{ color: aqiColor }}>{aqiLabel}</span>
              {aqi.pm25 > 0 && <span className="wb-detail-sub">PM2.5 · {aqi.pm25}</span>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}