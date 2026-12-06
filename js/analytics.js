/**
 * Compteur de visites anonyme sans cookies via GoatCounter (conforme RGPD).
 * Actif uniquement lorsqu'hébergé en HTTP(S) public (ignoré en local / file://).
 *
 * Configuration :
 * 1. Créez un compte gratuit sur https://www.goatcounter.com/signup
 * 2. Choisissez le code de site ci-dessous (ex. "plateau-moto-3d") ou adaptez GOATCOUNTER_CODE.
 */
(function () {
  var GOATCOUNTER_CODE = 'plateau-moto-3d';

  if (!GOATCOUNTER_CODE) return;
  if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
  if (
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '0.0.0.0' ||
    location.hostname.endsWith('.local')
  ) {
    return;
  }

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER_CODE + '.goatcounter.com/count');
  document.head.appendChild(script);
})();
