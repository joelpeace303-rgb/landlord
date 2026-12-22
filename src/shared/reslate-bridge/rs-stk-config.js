/* ===== M-PESA STK PUSH: SANDBOX TESTING ONLY =====
   These keys are visible to anyone who opens this page. That is fine for sandbox demos, NOT for live.
   For live: move them to a server and set pushUrl/statusUrl instead (the portal then uses those and ignores the keys).
   proxy: REQUIRED for browser testing. Browsers block direct calls to Safaricom (CORS).
          Deploy cors-worker.js on Cloudflare Workers (free) and paste its address below,
          e.g. proxy: 'https://mpesa-proxy.YOURNAME.workers.dev'   (no keys go in the worker) */
window.RS_STK_CONFIG = {
  env: 'sandbox',
  consumerKey: 'bACdh95QPy12xsq4Z5XpopguUpnFc7LmGhzhcS3I4P1EQhHq',
  consumerSecret: 'VGscXbVHksADrElzMLoheqQZjNy5X9Q3IyjVCLKu7CuD46yKK1Bsn66micepA3aU',
  shortcode: '174379',
  passkey: 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
  callbackUrl: 'https://example.com/stk-callback',
  proxy: '/api/mpesa',
  pushUrl: '', statusUrl: '', headers: {}
};
