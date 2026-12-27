// Le compteur de visites. Aucun cookie, aucun identifiant : la page vue, le temps passé, et les liens de contact ou de téléchargement touchés.
// Le même fichier sert sur nos logiciels : data-site (la seule adresse où il compte), data-vers (où il envoie), data-pages (les seules pages comptées).
// Refuser se fait sur la page /cookies, ou avec le réglage « Global Privacy Control » du navigateur.
(() => {
  const { site, vers = '/visite.php', pages } = document.currentScript?.dataset ?? {}; if (site && location.origin !== site) return;
  const cle = 'luciole-sans-mesure', zone = document.querySelector('[data-mesure]'); const lire = () => { try { return localStorage.getItem(cle) === 'oui'; } catch { return false; } }; let refus = lire();
  if (zone) {
    const b = zone.querySelector('button'), dit = zone.querySelector('[role=status]');
    const ecrire = () => { b.textContent = refus ? 'Me compter à nouveau' : 'Ne plus me compter'; dit.textContent = refus ? 'Vos visites ne sont pas comptées sur cet appareil.' : 'Vos visites sont comptées, sans savoir qui vous êtes.'; };
    zone.hidden = false; ecrire();
    b.addEventListener('click', () => { try { refus ? localStorage.removeItem(cle) : localStorage.setItem(cle, 'oui'); refus = !refus; ecrire(); } catch { dit.textContent = 'Votre navigateur refuse de garder ce choix. Écrivez-nous, ou activez « Global Privacy Control ».'; } });
  }
  if (navigator.webdriver || navigator.globalPrivacyControl || !navigator.sendBeacon) return;
  const ici = () => location.pathname.replace(/(.)\/$/, '$1'), permises = pages?.split(' '), permise = x => !permises || permises.some(m => m.endsWith('/*') ? x.startsWith(m.slice(0, -1)) : m === x);
  let p = ici(); const q = new URLSearchParams(location.search); let cumul = 0, depuis = 0;
  const dire = d => { if (!lire() && permise(p)) navigator.sendBeacon(vers, new URLSearchParams({ p, ...d })); };
  const campagne = q.get('utm_source') || (q.has('fbclid') ? 'Facebook' : q.has('gclid') ? 'Google' : q.has('ttclid') ? 'TikTok' : '');
  const vue = r => { cumul = 0; depuis = document.visibilityState === 'visible' ? performance.now() : 0; dire({ t: 'vue', r, c: campagne.slice(0, 40), z: Intl.DateTimeFormat().resolvedOptions().timeZone || '' }); };
  const pause = () => { if (!depuis) return; cumul += performance.now() - depuis; depuis = 0; if (cumul >= 1000) dire({ t: 'temps', s: Math.round(cumul / 1000) }); };
  const partir = () => vue(document.referrer.slice(0, 300));
  document.prerendering ? document.addEventListener('prerenderingchange', partir, { once: true }) : partir();
  document.addEventListener('visibilitychange', () => { document.visibilityState === 'hidden' ? pause() : depuis = depuis || performance.now(); });
  // Les logiciels changent de page sans recharger : on suit l'adresse, jamais ce qui la suit après « ? ».
  const changer = () => { if (ici() === p) return; pause(); p = ici(); vue(''); };
  if (pages) { for (const m of ['pushState', 'replaceState']) { const avant = history[m]; history[m] = function (...a) { const r = avant.apply(this, a); setTimeout(changer); return r; }; } addEventListener('popstate', () => setTimeout(changer)); }
  addEventListener('pagehide', pause); addEventListener('pageshow', e => { if (e.persisted) vue(''); });
  const toucher = e => {
    if (e.button < 2 && e.target.closest?.('[data-geste=compte]')) return dire({ t: 'geste', g: 'compte' });
    const a = e.target.closest?.('a[href]'); if (!a || e.button > 1) return; const u = new URL(a.href, location.href), nom = u.pathname.split('/').pop().replace(/[^\w.-]/g, '').slice(0, 80);
    if (u.protocol === 'tel:') dire({ t: 'geste', g: 'appel' }); else if (u.protocol === 'mailto:') dire({ t: 'geste', g: 'mail' });
    else if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(u.hostname)) dire({ t: 'geste', g: 'whatsapp' });
    else if (a.hasAttribute('download') || /\.(pdf|zip|apk|xlsx|docx|pptx|csv)$/i.test(u.pathname)) dire({ t: 'geste', g: 'fichier', x: nom });
    else if (/^https?:$/.test(u.protocol) && u.host !== location.host) dire({ t: 'geste', g: 'sortie', x: u.hostname.slice(0, 80) });
  };
  addEventListener('click', toucher, true); addEventListener('auxclick', toucher, true);
})();
