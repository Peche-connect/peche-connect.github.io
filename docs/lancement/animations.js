// Mouvement de la page /lancement, inspiré de la page vitrine A.E.G.I.S. (projet de fin d'année) :
//  1. apparitions douces des blocs quand ils arrivent à l'écran ;
//  2. « Une matinée au port » : sur grand écran, la section reste fixée et les fiches glissent de droite
//     à gauche au fil du défilement, avec une barre d'avancement. Sur téléphone : frise verticale.
// Rien ne bouge si le système demande moins d'animations : la page reste lisible telle quelle.
(function () {
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme) return;
  document.documentElement.classList.add('js');

  // 0. Titres qui se posent mot à mot : chaque mot devient un <span class="m"> (le texte reste lisible tel quel)
  var nMots = 0;
  function decouper(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (bout) {
          if (!bout) return;
          if (/^\s+$/.test(bout)) { frag.appendChild(document.createTextNode(bout)); return; }
          var sp = document.createElement('span');
          sp.className = 'm';
          sp.style.setProperty('--i', nMots++);
          sp.textContent = bout;
          frag.appendChild(sp);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) {
        decouper(n);
      }
    });
  }
  document.querySelectorAll('.mots-animes').forEach(function (el) { nMots = 0; decouper(el); });
  // le titre du haut joue tout de suite ; les autres quand ils arrivent à l'écran
  document.querySelectorAll('.bandeau .mots-animes').forEach(function (el) {
    requestAnimationFrame(function () { el.classList.add('joue'); });
  });

  // 1. Apparitions
  var blocs = document.querySelectorAll('.apparait, .au-defilement');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vu', 'joue'); obs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    blocs.forEach(function (b) { obs.observe(b); });
  } else {
    blocs.forEach(function (b) { b.classList.add('vu', 'joue'); });
  }

  // 2. Fiches qui défilent (grand écran)
  var section = document.getElementById('matinee');
  if (!section) return;
  var piste = section.querySelector('.matinee-piste');
  var avance = section.querySelector('.matinee-avance span');
  var fiches = section.querySelectorAll('.fiche');
  var grand = window.matchMedia('(min-width: 900px)');
  var distance = 0;

  function mesurer() {
    if (!grand.matches) {
      fiches.forEach(function (f) { f.style.transform = ''; });
      section.classList.remove('defile');
      section.style.removeProperty('--hauteur');
      piste.style.transform = '';
      return;
    }
    section.classList.add('defile');
    distance = Math.max(0, piste.scrollWidth - document.documentElement.clientWidth);
    // un écran de hauteur, plus autant de défilement que la piste est longue
    section.style.setProperty('--hauteur', (window.innerHeight + distance * 1.15) + 'px');
    placer();
  }

  function placer() {
    if (!section.classList.contains('defile')) return;
    var r = section.getBoundingClientRect();
    var parcours = section.offsetHeight - window.innerHeight;
    var p = parcours > 0 ? Math.min(1, Math.max(0, -r.top / parcours)) : 0;
    piste.style.transform = 'translateX(' + (-p * distance) + 'px)';
    if (avance) avance.style.width = (p * 100) + '%';
    // la fiche la plus proche du centre est un peu plus grande
    var centre = window.innerWidth / 2, meilleure = null, plusPres = Infinity;
    fiches.forEach(function (f) {
      var b = f.getBoundingClientRect();
      var d = Math.abs(b.left + b.width / 2 - centre);
      var ecart = Math.min(1, d / window.innerWidth);
      f.style.transform = 'scale(' + (1 - ecart * 0.12).toFixed(3) + ')';
      if (d < plusPres) { plusPres = d; meilleure = f; }
    });
    fiches.forEach(function (f) { f.classList.toggle('active', f === meilleure && plusPres < window.innerWidth * 0.3); });
  }

  // Téléphone : la fiche au milieu de l'écran s'anime (le pêcheur se lève)
  if ('IntersectionObserver' in window) {
    var obsFiches = new IntersectionObserver(function (entrees) {
      if (grand.matches) return;
      entrees.forEach(function (e) { e.target.classList.toggle('active', e.isIntersecting); });
    }, { rootMargin: '-35% 0px -35% 0px' });
    fiches.forEach(function (f) { obsFiches.observe(f); });
  }

  var demande = false;
  window.addEventListener('scroll', function () {
    if (demande) return;
    demande = true;
    requestAnimationFrame(function () { demande = false; placer(); });
  }, { passive: true });
  window.addEventListener('resize', mesurer);
  if (grand.addEventListener) grand.addEventListener('change', mesurer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);
  mesurer();
})();
