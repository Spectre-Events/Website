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
     - categorie : "entreprise", "mariage" ou "privee" (sert à mettre en avant
                   le bon avis sur chaque page)

   La note moyenne et le nombre d'avis sont calculés automatiquement.
   Penser à changer le ?v= de avis-google.js dans les pages après modification.
   ========================================================================== */

var AVIS_GOOGLE = [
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

var FICHE_GOOGLE = 'https://share.google/UIvnrle2YdtjtKtim';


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

  function carte(a) {
    return '<article class="g-avis">' +
      '<header class="g-avis-tete">' +
        '<span class="g-initiale" aria-hidden="true">' + echapper(a.nom.charAt(0)) + '</span>' +
        '<span class="g-auteur"><strong>' + echapper(a.nom) + '</strong>' +
        '<span class="g-source">' + LOGO_G + 'Avis Google · ' + echapper(a.date) + '</span></span>' +
      '</header>' +
      etoiles(a.note) +
      '<p>' + echapper(a.texte) + '</p>' +
    '</article>';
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
      // Bandeau qui défile : les avis sont répétés pour remplir les grands
      // écrans, puis la série est doublée pour que la boucle soit continue.
      var LARGEUR_CARTE = 360;   // largeur d'une carte + espace (px, approx.)
      var repetitions = Math.max(1, Math.ceil(1600 / (liste.length * LARGEUR_CARTE)));
      var serie = '';
      for (var i = 0; i < repetitions; i++) {
        serie += liste.map(function (a) {
          var html = carte(a);
          // Les copies sont ignorées par les lecteurs d'écran
          return i ? html.replace('<article class="g-avis"', '<article class="g-avis g-copie" aria-hidden="true"') : html;
        }).join('');
      }
      var duree = Math.round(liste.length * repetitions * LARGEUR_CARTE / 35); // ~35 px par seconde
      cartes =
        '<div class="g-defile">' +
          '<div class="g-piste" style="animation-duration:' + duree + 's">' +
            '<div class="g-serie">' + serie + '</div>' +
            '<div class="g-serie g-serie-copie" aria-hidden="true">' + serie.replace(/<article class="g-avis"/g, '<article class="g-avis g-copie" aria-hidden="true"') + '</div>' +
          '</div>' +
        '</div>';
    } else {
      cartes = '<div class="g-liste">' + liste.map(carte).join('') + '</div>';
    }

    bloc.innerHTML =
      '<div class="g-resume">' + LOGO_G +
        '<span class="g-resume-note">' + moyenneTexte + '</span>' + etoiles(moyenne) +
        '<span class="g-resume-total">' + total + ' avis Google</span>' +
      '</div>' +
      cartes +
      '<a class="btn-outline negro g-bouton" href="' + FICHE_GOOGLE + '" target="_blank" rel="noopener noreferrer">Voir nos avis sur Google</a>';
  });
})();
