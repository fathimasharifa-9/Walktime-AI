/**
 * Monuments that have a 3D model. Each entry loads that monument's component
 * data on demand, so nothing about a model is fetched until it is opened.
 */
export const EXPLORE_DATA = {
  'hampi-virupaksha': () => import('./components/hampi-virupaksha.json'),
};

export const hasModel = (id) => Object.hasOwn(EXPLORE_DATA, id);
