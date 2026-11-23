import React, { useEffect, useState } from 'react';
import { useThreeD } from '../context/ThreeDContext';

/**
 * CursorGlow Component
 * 
 * Renders a subtle ambient golden light halo that smoothly tracks
 * the user's cursor across the viewport.
 * Automatically disabled on touch screens and when reduced motion is preferred.
 */
export default function CursorGlow() {
  const { reducedMotion, is3DEnabled } = useThreeD();
  const [position, setPosition] = useState({ x: -200, y: -200 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Disable on mobile/touch devices or reduced motion
    if (reducedMotion || !is3DEnabled || 'ontouchstart' in window) {
      return;
    }

    const handleMouseMove = (e) => {
      setPosition({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [reducedMotion, is3DEnabled, isVisible]);

  if (reducedMotion || !is3DEnabled || !isVisible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        transform: `translate3d(${position.x - 160}px, ${position.y - 160}px, 0)`,
        willChange: 'transform',
      }}
      className="fixed top-0 left-0 w-80 h-80 rounded-full bg-amber-500/8 blur-[100px] pointer-events-none z-50 transition-transform duration-75 ease-out"
    />
  );
}
