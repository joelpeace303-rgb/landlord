/* ===== M-PESA STK PUSH: SANDBOX TESTING ONLY =====
   No keys live here any more: the server (Cloudflare Worker) holds them, entered under Payments → Developer access.
   For live: move them to a server and set pushUrl/statusUrl instead (the portal then uses those and ignores the keys).
   proxy: REQUIRED for browser testing. Browsers block direct calls to Safaricom (CORS).
          Deploy cors-worker.js on Cloudflare Workers (free) and paste its address below,
          e.g. proxy: 'https://mpesa-proxy.YOURNAME.workers.dev'   (no keys go in the worker) */
window.RS_STK_CONFIG = {
  env: 'sandbox',
  proxy: '/api/mpesa',
  pushUrl: '', statusUrl: '', headers: {}
};
