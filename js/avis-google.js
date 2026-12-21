/* ==========================================================================
   AVIS GOOGLE
   Source unique des avis affichés sur le site (accueil, mariages, soirées
   privées, entreprises, page Avis).

   Pour ajouter un avis : copier un bloc { … } dans la liste ci-dessous, en
   haut (le plus récent en premier), et recopier l'avis tel qu'il apparaît
   sur la fiche Google, sans le modifier.
     - nom       : nom affiché sur Google
     - note      : nombre d'étoiles (1 à 5)
     - date      : mois de publication, ex. « décembre 2026 »
     - texte     : texte de l'avis, mot pour mot
     - categorie : "entreprise", "mariage", "privee", ou '' si inconnue (sert à
                   mettre en avant le bon avis sur chaque page)

   La note moyenne et le nombre d'avis sont calculés automatiquement.
   Penser à changer le ?v= de avis-google.js dans les pages après modification.
   ========================================================================== */

var AVIS_GOOGLE = [
  {
    nom: 'Gaspard Ollier',
    note: 5,
    date: 'décembre 2026',
    texte: 'Super dj ! Installation propre et qualitative. Je recommande.',
    categorie: ''
  },
  {
    nom: 'Krystel Joinet',
    note: 5,
    date: 'décembre 2026',
    texte: 'Extra : service impeccable, qualité au top ! On a adoré ! Un grand merci',
    categorie: 'privee'
  },
  {
    nom: 'Edmond Chénel',
    note: 5,
    date: 'décembre 2026',
    texte: 'Super presta à Troyes pour notre congrès annuel, 250 personnes qui ont dansé jusqu\'à la fermeture au son de Maxime, à l\'écoute, arrangeant et professionnel. Je recommande !',
    categorie: 'entreprise'
  }
];

var FICHE_GOOGLE = 'https://www.google.com/maps/search/?api=1&query=Spectre%20Events&query_place_id=ChIJ16v4zBpXi28R6C7uoahoFl0';


/* ---- Affichage (pas besoin de modifier la suite) ------------------------ */
(function () {
  var LOGO_G = '<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
    '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
    '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>' +
    '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>' +
    '</svg>';

  function echapper(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function etoiles(n) {
    var plein = Math.round(n);
    return '<span class="g-etoiles" role="img" aria-label="' + String(n).replace('.', ',') + ' sur 5">' +
      '★★★★★'.slice(0, plein) + '<span class="g-etoiles-vides">' + '★★★★★'.slice(plein) + '</span></span>';
  }

  // Chaque carte est un lien vers la fiche Google. Les copies du bandeau
  // (copie = true) sont ignorées par les lecteurs d'écran et la touche Tab.
  function carte(a, copie) {
    return '<a class="g-avis" href="' + FICHE_GOOGLE + '" target="_blank" rel="noopener noreferrer"' +
      (copie ? ' aria-hidden="true" tabindex="-1"' : ' aria-label="Avis de ' + echapper(a.nom) + ' sur Google"') + '>' +
      '<span class="g-avis-tete">' +
        '<span class="g-initiale" aria-hidden="true">' + echapper(a.nom.charAt(0)) + '</span>' +
        '<span class="g-auteur"><strong>' + echapper(a.nom) + '</strong>' +
        '<span class="g-source">' + LOGO_G + 'Avis Google · ' + echapper(a.date) + '</span></span>' +
      '</span>' +
      etoiles(a.note) +
      '<span class="g-texte">' + echapper(a.texte) + '</span>' +
    '</a>';
  }

  var total = AVIS_GOOGLE.length;
  if (!total) return;
  var moyenne = AVIS_GOOGLE.reduce(function (s, a) { return s + a.note; }, 0) / total;
  var moyenneTexte = moyenne.toFixed(1).replace('.', ',');

  document.querySelectorAll('[data-avis-google]').forEach(function (bloc) {
    var categorie = bloc.getAttribute('data-categorie');
    var max = parseInt(bloc.getAttribute('data-max'), 10) || total;

    // Avis de la catégorie de la page d'abord, puis les autres
    var liste = AVIS_GOOGLE.slice();
    if (categorie) {
      liste.sort(function (a, b) {
        return (b.categorie === categorie) - (a.categorie === categorie);
      });
    }
    liste = liste.slice(0, max);

    var cartes;
    if (liste.length > 1) {
      // Bandeau qui avance d'un avis à la fois : les avis sont répétés pour
      // remplir les grands écrans, puis la série est doublée pour que la
      // boucle reprenne sans saut.
      var LARGEUR_CARTE = 360;   // largeur d'une carte + espace (px, approx.)
      var repetitions = Math.max(1, Math.ceil(1600 / (liste.length * LARGEUR_CARTE)));
      var serie = '', serieCopie = '';
      for (var i = 0; i < repetitions; i++) {
        liste.forEach(function (a) {
          serie += i ? carte(a, true).replace('class="g-avis"', 'class="g-avis g-copie"') : carte(a);
          serieCopie += carte(a, true);
        });
      }
      cartes =
        '<div class="g-defile">' +
          '<div class="g-piste">' +
            '<div class="g-serie">' + serie + '</div>' +
            '<div class="g-serie g-serie-copie" aria-hidden="true">' + serieCopie + '</div>' +
          '</div>' +
        '</div>';
    } else {
      cartes = '<div class="g-liste">' + liste.map(function (a) { return carte(a); }).join('') + '</div>';
    }

    bloc.innerHTML =
      '<div class="g-resume">' + LOGO_G +
        '<span class="g-resume-note">' + moyenneTexte + '</span>' + etoiles(moyenne) +
        '<span class="g-resume-total">' + total + ' avis Google</span>' +
      '</div>' +
      cartes +
      '<a class="btn-outline negro g-bouton" href="' + FICHE_GOOGLE + '" target="_blank" rel="noopener noreferrer">Voir nos avis sur Google</a>';

    if (liste.length > 1) defiler(bloc, liste.length);
  });

  // Fait avancer le bandeau d'une carte toutes les PAUSE millisecondes.
  // Après autant de pas qu'il y a d'avis différents, la position est
  // identique au départ : on y revient sans animation, invisible à l'œil.
  function defiler(bloc, nbAvis) {
    var PAUSE = 4000;
    var zone = bloc.querySelector('.g-defile');
    var piste = bloc.querySelector('.g-piste');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var position = 0, survol = false;
    function pas() {
      var c = piste.querySelectorAll('.g-avis');
      return c[1].offsetLeft - c[0].offsetLeft;   // largeur d'une carte + espace
    }
    function avancer() {
      if (survol || document.hidden) return;
      position++;
      piste.style.transition = '';
      piste.style.transform = 'translateX(' + (-position * pas()) + 'px)';
    }
    piste.addEventListener('transitionend', function () {
      if (position >= nbAvis) {
        position = 0;
        piste.style.transition = 'none';
        piste.style.transform = 'translateX(0)';
      }
    });
    zone.addEventListener('mouseenter', function () { survol = true; });
    zone.addEventListener('mouseleave', function () { survol = false; });
    setInterval(avancer, PAUSE);
  }
})();
