import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { ThreeDProvider } from './context/ThreeDContext';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';

// The 3D viewer and three.js load only when a model is opened.
const ExplorePage = lazy(() => import('./pages/ExplorePage'));

function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <p className="eyebrow">Page not found</p>
      <h1 className="text-4xl">This path leads nowhere.</h1>
      <Link to="/" className="text-accent underline underline-offset-4">Back to the start</Link>
    </main>
  );
}

export default function App() {
  return (
    <ThreeDProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route
            path="/explore/:id"
            element={
              <Suspense fallback={<div className="fixed inset-0 bg-[#ebe5d9]" />}>
                <ExplorePage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThreeDProvider>
  );
}
