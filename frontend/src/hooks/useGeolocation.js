import { useState, useEffect, useCallback, useRef } from 'react';
import { isInsideKarnataka, SIMULATED_LOCATIONS } from '../utils/geoUtils';

/**
 * useGeolocation Hook
 * 
 * Manages browser GPS and location simulation for WalkTime AI.
 * Handles permission denied, timeout, and positioning errors with friendly messages.
 * Note: Geolocation API functions securely on http://localhost without requiring HTTPS.
 */
const HAMPI_FALLBACK = { latitude: 15.3350, longitude: 76.4600 };

export function useGeolocation() {
  // Incremented on every location change; GPS callbacks from an older request
  // are ignored so they can't overwrite a simulation the user picked meanwhile.
  const requestIdRef = useRef(0);
  const [selectedSimId, setSelectedSimId] = useState('real-gps'); // Default to real browser GPS first
  const [coords, setCoords] = useState(HAMPI_FALLBACK);
  const [locationName, setLocationName] = useState('your location');
  const [isSimulated, setIsSimulated] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Function to switch to real browser GPS
  const requestRealGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Your browser can’t share location, so distances are shown from Hampi.');
      setSelectedSimId('sim-hampi');
      setCoords(HAMPI_FALLBACK);
      setLocationName('Hampi (sample location)');
      setIsSimulated(true);
      setIsLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (requestId !== requestIdRef.current) return;
        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });
        setLocationName('your location');
        setIsSimulated(false);
        setSelectedSimId('real-gps');
        setIsLoading(false);
      },
      (err) => {
        if (requestId !== requestIdRef.current) return;
        setIsLoading(false);
        let message = 'Unable to retrieve your location.';
        switch (err.code) {
          case err.PERMISSION_DENIED:
            message = 'Location access was blocked, so distances are shown from Hampi. Allow location in your browser to use your real position.';
            break;
          case err.POSITION_UNAVAILABLE:
            message = 'Your location isn’t available right now, so distances are shown from Hampi.';
            break;
          case err.TIMEOUT:
            message = 'Finding your location took too long, so distances are shown from Hampi.';
            break;
          default:
            message = err.message || message;
        }
        setError(message);
        // Fall back to simulated Hampi so the user is not left stranded
        setSelectedSimId('sim-hampi');
        setCoords(HAMPI_FALLBACK);
        setLocationName('Hampi (sample location)');
        setIsSimulated(true);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, []);

  // Request browser GPS immediately on initial mount
  useEffect(() => {
    requestRealGPS();
    // Invalidate the pending request on unmount (and on StrictMode's re-mount).
    return () => { requestIdRef.current++; };
  }, [requestRealGPS]);

  // Function to switch between simulated locations or trigger real GPS
  const selectSimulation = useCallback((simId) => {
    setError(null);

    if (simId === 'real-gps') {
      requestRealGPS();
      return;
    }

    const target = SIMULATED_LOCATIONS.find((loc) => loc.id === simId);
    if (target) {
      requestIdRef.current++;
      setSelectedSimId(target.id);
      setCoords({ latitude: target.lat, longitude: target.lon });
      setLocationName(target.name);
      setIsSimulated(true);
      setIsLoading(false);
    }
  }, [requestRealGPS]);

  const inKarnataka = coords ? isInsideKarnataka(coords.latitude, coords.longitude) : false;

  const modeLabel = isLoading
    ? 'Mode: Acquiring Real GPS...'
    : isSimulated
    ? (error ? 'Mode: Simulated Location (Fallback)' : 'Mode: Simulated Location')
    : 'Mode: Live Device GPS';

  return {
    coords,
    locationName,
    isSimulated,
    selectedSimId,
    inKarnataka,
    error,
    isLoading,
    modeLabel,
    selectSimulation,
    requestRealGPS,
    simulatedOptions: SIMULATED_LOCATIONS,
  };
}
