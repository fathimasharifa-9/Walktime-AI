import React, { createContext, useContext, useState, useEffect } from 'react';

const ThreeDContext = createContext({
  is3DEnabled: true,
  toggle3D: () => {},
  isWebGLSupported: true,
  reducedMotion: false,
});

/**
 * Checks if the user's browser/device supports WebGL
 */
function checkWebGLSupport() {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}

/**
 * ThreeDProvider
 * 
 * Manages the global toggle for 3D visual effects:
 * - Persists preference to localStorage ('walktime_3d_enabled')
 * - Auto-disables if user has 'prefers-reduced-motion' enabled
 * - Auto-disables if WebGL is unsupported
 */
export function ThreeDProvider({ children }) {
  const [isWebGLSupported] = useState(() => checkWebGLSupport());
  const [reducedMotion, setReducedMotion] = useState(false);

  const [is3DEnabled, setIs3DEnabled] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('walktime_3d_enabled');
    if (saved !== null) {
      return saved === 'true';
    }
    return true;
  });

  useEffect(() => {
    // Check prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);

      const handleChange = (e) => {
        setReducedMotion(e.matches);
        if (e.matches) {
          setIs3DEnabled(false);
        }
      };

      mediaQuery.addEventListener('change', handleChange);
      if (mediaQuery.matches) {
        setIs3DEnabled(false);
      }

      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, []);

  const toggle3D = () => {
    setIs3DEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('walktime_3d_enabled', String(next));
      return next;
    });
  };

  const effective3D = is3DEnabled && isWebGLSupported && !reducedMotion;

  return (
    <ThreeDContext.Provider
      value={{
        is3DEnabled: effective3D,
        raw3DPreference: is3DEnabled,
        toggle3D,
        isWebGLSupported,
        reducedMotion,
      }}
    >
      {children}
    </ThreeDContext.Provider>
  );
}

export function useThreeD() {
  return useContext(ThreeDContext);
}
