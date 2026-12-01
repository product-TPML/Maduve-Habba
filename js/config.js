// Season settings. Change the sponsor here; nothing else needs editing.
window.MH_CONFIG = {
  // Same-origin on prajavani.net. serve.py proxies this path for local preview,
  // because the API sends no CORS headers.
  apiBase: '/maduvehabba/api/v1',
  imageBase: 'https://media.assettype.com/',

  // Saved stories, used when the API cannot be reached. Refresh with: python snapshot.py
  savedBase: 'data',
  // GitHub Pages can never reach the API, so it goes straight to the saved stories.
  savedOnly: location.hostname.endsWith('.github.io'),

  // Set to null when there is no sponsor: every placement disappears.
  // LAST SEASON'S SPONSOR. Confirm the sponsor, artwork and tracking link before launch.
  sponsor: {
    name: 'GRT Brides',
    url: 'https://www.grtjewels.com/grtbrides/?utm_source=Prajavani&utm_medium=banner_fixed&utm_campaign=GRTBrides_BLR_26&utm_id=26',
    logo: { src: 'assets/sponsor-logo.webp', width: 244, height: 92, background: '#fff6cf' },
    // Woven into the opening curtain. Use a transparent image that includes "Powered by".
    curtain: { src: 'assets/sponsor-curtain.webp' },
    panel: { src: 'assets/sponsor-showcase.webp', width: 1200, height: 1500 }
  }
};
