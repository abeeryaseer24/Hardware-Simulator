// On/off switches for the December 2026 additions. Set one to false to hide that feature
// without touching any other code; saved boards are not affected either way.
export const FEATURES = {
  analyse: true,   // Analog Lab "Analyse" tab: live schematic, Bode plot, curve tracer
  projects: true,  // "Projects" button on the benches: named saves, export and import
  help: true,      // "?" help overlay on the benches
  tour: true,      // 60-second first-build tutorial on the free analog board
  realistic: true, // "Realistic" button on the analog bench (off by default even when shown)
};
