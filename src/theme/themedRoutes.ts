/**
 * Tab routes whose screens follow the app theme (light/dark). The tab bar
 * uses the app tokens on these routes and the dark tokens elsewhere, so
 * not-yet-migrated (dark) screens keep a matching dark tab bar in light mode.
 * Add a route here when its screen migrates to the themed primitives.
 */
export const THEMED_ROUTES: ReadonlySet<string> = new Set([
  'Home',
  'Trends',
  'WaterStack',
  'Settings',
]);
