import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThreeDProvider } from './context/ThreeDContext';
import CursorGlow from './components/CursorGlow';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';

/**
 * App Component
 * 
 * Provides global ThreeDProvider context, ambient CursorGlow, and client-side routing:
 * - "/" renders the cinematic scroll-driven 3D LandingPage
 * - "/dashboard" renders the DashboardPage with signature 3D Karnataka Map
 */
export default function App() {
  return (
    <ThreeDProvider>
      <CursorGlow />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </BrowserRouter>
    </ThreeDProvider>
  );
}
