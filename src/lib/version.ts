/** This version's build time, e.g. "Dec 6, 10:09 AM" (set in vite.config.ts). */
export const versionLabel = new Date(__BUILD_TIME__).toLocaleString('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
