// Base URL of the FastAPI backend. Empty by default so requests go through the
// Vite dev proxy (see vite.config.js); set VITE_API_URL for deployed builds.
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const apiUrl = (path) => {
  if (/^https?:\/\//.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
};
