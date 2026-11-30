// Conta uma visita: página, de onde veio e um id aleatório do navegador. Sem cookies de terceiros.
(function () {
  try {
    var k = 'perseu:visitante', v = localStorage.getItem(k);
    if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem(k, v); }
    var q = new URLSearchParams(location.search), utm = null;
    if (q.get('utm_source') || q.get('utm_medium') || q.get('utm_campaign')) utm = { source: q.get('utm_source'), medium: q.get('utm_medium'), campaign: q.get('utm_campaign') };
    var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : null;
    var corpo = JSON.stringify({ caminho: location.pathname, origem: ref, utm: utm, visitante: v });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([corpo], { type: 'application/json' }));
    else fetch('/api/track', { method: 'POST', body: corpo, headers: { 'content-type': 'application/json' }, keepalive: true });
  } catch (e) {}
})();
