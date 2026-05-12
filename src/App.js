import './App.css';
import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import News from './components/News';
import SportsPage from './components/SportsPage';
import BusinessPage from './components/BusinessPage';
import EntertainmentPage from './components/EntertainmentPage';
import SearchResults from "./components/SearchResults";
import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router-dom";

const API_KEY = "pub_f5852f040b534a5fa7bda82c4abe0feb";

function App() {
  const [mode, setMode]       = useState('dark');
  const [country, setCountry] = useState('us');

  useEffect(() => {
    document.body.classList.remove('light-mode');
    fetch("https://api.country.is/")
      .then(r => r.json())
      .then(data => setCountry((data?.country || 'US').toLowerCase()))
      .catch(() => setCountry('us'));
  }, []);

  const toggleMode = () => {
    if (mode === 'dark') {
      setMode('light');
      document.body.classList.add('light-mode');
    } else {
      setMode('dark');
      document.body.classList.remove('light-mode');
    }
  };

  const commonProps = { mode, apiKey: API_KEY, country, pageSize: 9 };
  const intlCountry = country !== 'us' ? 'us' : '';
  const intlProps   = { mode, apiKey: API_KEY, country: intlCountry, pageSize: 9 };

  return (
    <div>
      <Router>
        <Navbar mode={mode} toggleMode={toggleMode} country={country} />
        <Routes>
          <Route path="/"              element={<News            key={`national-${country}`}   {...commonProps} category="top"     isNational={true}  />} />
          <Route path="/International" element={<News            key={`intl-${intlCountry}`}   {...intlProps}   category="top"     isNational={false} />} />
          <Route path="/Sports"        element={<SportsPage      key={`sports-${country}`}     apiKey={API_KEY} country={country}  mode={mode} />} />
          <Route path="/Business"      element={<BusinessPage    key={`business-${country}`}   apiKey={API_KEY} country={country}  mode={mode} />} />
          <Route path="/Science"       element={<News            key="science"                 {...intlProps}   category="science"        />} />
          <Route path="/Technology"    element={<News            key="technology"              {...intlProps}   category="technology"     />} />
          <Route path="/Health"        element={<News            key={`health-${country}`}     {...commonProps} category="health"         />} />
          <Route path="/Entertainment" element={<EntertainmentPage key={`ent-${country}`}      apiKey={API_KEY} country={country}  mode={mode} />} />
          <Route path="/search"        element={<SearchResults   mode={mode} apiKey={API_KEY}  country={country} />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;