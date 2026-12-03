// BiblioLab: kullanım istatistiği.
// Olaylar bbasaran.net/api/bibliolab adresine gönderilir ve bbasaran.net panelinin
// İstatistik > BiblioLab sekmesinde görünür. Gönderilenler: olayın türü (ziyaret,
// analiz, yapay zekâ isteği), hangi mod, hangi veri kaynağı, kaç kayıt işlendiği,
// cihaz türü ve tarayıcıyı tanıyan rastgele bir ziyaretçi numarası (bl_z çerezi, 1 yıl).
// Sorgu metni, yayın verisi, IP adresi, e-posta ya da API anahtarı gönderilmez.
// Tarayıcısında izlenmeme tercihi (Do Not Track) açık olandan hiçbir şey gönderilmez.
(function () {
  'use strict';
  var ADRES = 'https://bbasaran.net/api/bibliolab';
  var CEREZ = 'bl_z';
  var YIL_SN = 365 * 86400;
  var kapali = navigator.doNotTrack === '1' || window.doNotTrack === '1';

  function rastgele(n) {
    var s = '';
    try {
      var b = new Uint8Array(n);
      crypto.getRandomValues(b);
      for (var i = 0; i < n; i++) s += (b[i] % 36).toString(36);
    } catch (e) {
      while (s.length < n) s += Math.random().toString(36).slice(2);
    }
    return s.slice(0, n);
  }

  // Tarayıcıyı tanıyan numara: ilk ziyarette üretilir, her ziyarette süresi bir yıl uzar.
  var ziyaretciNo = '';
  function ziyaretci() {
    if (ziyaretciNo) return ziyaretciNo;
    var m = document.cookie.match(/(?:^|;\s*)bl_z=([a-z0-9]{8,24})/);
    ziyaretciNo = m ? m[1] : rastgele(16);
    try {
      document.cookie = CEREZ + '=' + ziyaretciNo + '; Max-Age=' + YIL_SN + '; Path=/; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) { /* çerez yazılamazsa numara bu sayfa için geçerli kalır */ }
    return ziyaretciNo;
  }

  var oturumNo = '';
  function oturum() {
    if (oturumNo) return oturumNo;
    try {
      oturumNo = sessionStorage.getItem('bl_oturum') || '';
      if (!oturumNo) { oturumNo = rastgele(10); sessionStorage.setItem('bl_oturum', oturumNo); }
    } catch (e) { oturumNo = rastgele(10); }
    return oturumNo;
  }

  function cihaz() {
    var w = Math.min(window.screen ? screen.width : 9999, window.innerWidth || 9999);
    if (/iPad|Tablet/i.test(navigator.userAgent) || (w >= 600 && w < 1024 && 'ontouchstart' in window)) return 'tablet';
    if (w < 600) return 'telefon';
    return 'masaustu';
  }

  var SAYFA = /uzman/.test(location.pathname) ? 'uzman' : 'rehberli';

  function gonder(tur, v) {
    if (kapali) return;
    v = v || {};
    var g = {
      tur: tur, sayfa: SAYFA,
      kaynak: v.kaynak || null, alt: v.alt || null,
      kayit: typeof v.kayit === 'number' ? Math.max(0, Math.round(v.kayit)) : null,
      basari: typeof v.basari === 'boolean' ? v.basari : null,
      ziyaretci: ziyaretci(), oturum: oturum(), cihaz: cihaz()
    };
    var govde = JSON.stringify(g);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ADRES, new Blob([govde], { type: 'text/plain' }))) return;
    } catch (e) { /* aşağıdaki yola düşer */ }
    try { fetch(ADRES, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: govde, keepalive: true }); } catch (e) {}
  }

  // Kayıtların kaynak adları (OpenAlex, TR Dizin, Scopus CSV...) tekilleştirilip birleştirilir.
  function kaynaklar(recs, yedek) {
    var g = {};
    (recs || []).forEach(function (r) { if (r && r.src) g[r.src] = 1; });
    var a = Object.keys(g).sort();
    return a.length ? a.join(' + ').slice(0, 60) : (yedek || null);
  }

  window.blOlay = gonder;
  window.blKaynaklar = kaynaklar;

  // Ziyaret: her sayfa için oturumda bir kez.
  try {
    var k = 'bl_ziyaret_' + SAYFA;
    if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); gonder('ziyaret'); }
  } catch (e) { gonder('ziyaret'); }
})();
