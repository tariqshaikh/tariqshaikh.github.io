/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import Portfolio from './components/Portfolio';
import Homebase from './components/Homebase';
import HomebaseTownPage from './components/HomebaseTownPage';
import Orbit from './components/Orbit';
import NetWorth from './components/NetWorth';
import NetWorthHistory from './components/NetWorthHistory';
import PMPrism from './components/PMPrism';
import SlopBowl from './components/SlopBowl';
import Acumen from './components/Acumen';
import AcumenPalettes from './components/AcumenPalettes';
import VisitorInsights from './components/VisitorInsights';
import Login from './components/Login';
import Waves from './components/Waves';
import WavesThemePreview from './components/WavesThemePreview';
import PortfolioV2 from './components/PortfolioV2';
import PortfolioV3 from './components/PortfolioV3';
import CapitalDeployment from './components/CapitalDeployment';
import OrbitLogos from './components/OrbitLogos';

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Portfolio />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/login" element={<Login />} />
        <Route path="/homebase" element={<Homebase />} />
        <Route path="/homebase/:townSlug" element={<HomebaseTownPage />} />
        <Route path="/orbit" element={<Orbit />} />
        <Route path="/waves" element={<Waves />} />
        <Route path="/waves/:tripId" element={<Waves />} />
        <Route path="/waves-preview" element={<WavesThemePreview />} />
        <Route path="/portfolio-v2" element={<PortfolioV2 />} />
        <Route path="/portfolio-v3" element={<PortfolioV3 />} />
        <Route path="/prism" element={<PMPrism />} />
        <Route path="/slopbowl" element={<SlopBowl />} />
        <Route path="/acumen" element={<Acumen />} />
        <Route path="/acumen/palettes" element={<AcumenPalettes />} />
        <Route path="/orbit/dashboard" element={<Orbit />} />
        <Route path="/orbit/balance-sheet" element={<NetWorth />} />
        <Route path="/orbit/history" element={<NetWorthHistory />} />
        <Route path="/orbit/simulator" element={<Orbit />} />
        <Route path="/orbit/capital-deployment" element={<CapitalDeployment />} />
        <Route path="/orbit/logos" element={<OrbitLogos />} />
        <Route path="/admin/visitors" element={<VisitorInsights />} />
      </Routes>
    </Router>
  );
}

