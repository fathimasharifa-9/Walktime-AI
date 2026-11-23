import { useState, useEffect, useCallback } from 'react';
import { isInsideKarnataka, SIMULATED_LOCATIONS } from '../utils/geoUtils';

/**
 * useGeolocation Hook
 * 
 * Manages browser GPS and location simulation for WalkTime AI.
 * Handles permission denied, timeout, and positioning errors with friendly messages.
 * Note: Geolocation API functions securely on http://localhost without requiring HTTPS.
 */
export function useGeolocation() {
  const [selectedSimId, setSelectedSimId] = useState('real-gps'); // Default to real browser GPS first
  const [coords, setCoords] = useState({ latitude: 15.3350, longitude: 76.4600 });
  const [locationName, setLocationName] = useState('Acquiring Real Device GPS...');
  const [isSimulated, setIsSimulated] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Function to switch to real browser GPS
  const requestRealGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Using simulated Hampi location.');
      setSelectedSimId('sim-hampi');
      setCoords({ latitude: 15.3350, longitude: 76.4600 });
      setLocationName('Hampi, Vijayanagara (Fallback)');
      setIsSimulated(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });
        setLocationName('Your Device GPS');
        setIsSimulated(false);
        setSelectedSimId('real-gps');
        setIsLoading(false);
      },
      (err) => {
        setIsLoading(false);
        let message = 'Unable to retrieve your location.';
        switch (err.code) {
          case err.PERMISSION_DENIED:
            message = 'GPS permission was denied by your browser. Switched to fallback simulated location (Hampi).';
            break;
          case err.POSITION_UNAVAILABLE:
            message = 'GPS signal is currently unavailable on your device. Switched to fallback simulated location (Hampi).';
            break;
          case err.TIMEOUT:
            message = 'GPS request timed out. Switched to fallback simulated location (Hampi).';
            break;
          default:
            message = err.message || message;
        }
        setError(message);
        // Fall back to simulated Hampi so the user is not left stranded
        setSelectedSimId('sim-hampi');
        setCoords({ latitude: 15.3350, longitude: 76.4600 });
        setLocationName('Hampi, Vijayanagara (Fallback)');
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
