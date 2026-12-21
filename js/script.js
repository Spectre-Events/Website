// ==============================================================================
// SCRIPT.JS : Comportement et soumission du formulaire de devis
// ==============================================================================

// 1) Récupération des éléments du formulaire
const formulaire = document.getElementById('f');
const message = document.getElementById('ok');

// 2) Suivi de provenance sans cookie (sessionStorage uniquement, conforme zéro-traceur)
(function enregistrerProvenance() {
  try {
    if (!sessionStorage.getItem('spectre_landing')) {
      sessionStorage.setItem('spectre_landing', location.pathname + location.search);
    }
    if (!sessionStorage.getItem('spectre_referrer') && document.referrer) {
      sessionStorage.setItem('spectre_referrer', document.referrer);
    }
    const params = new URLSearchParams(location.search);
    const utm = ['utm_source', 'utm_medium', 'utm_campaign']
      .map(k => params.get(k) ? k.replace('utm_', '') + '=' + params.get(k) : '')
      .filter(Boolean)
      .join(', ');
    if (utm && !sessionStorage.getItem('spectre_utm')) {
      sessionStorage.setItem('spectre_utm', utm);
    }
  } catch (err) {
    // Stockage indisponible (navigation privée stricte) : ignoré silencieusement
  }
})();

// Adaptation UX pour les demandes d'entreprise (?type=entreprise)
if (formulaire && new URLSearchParams(location.search).get('type') === 'entreprise') {
  const intro = document.querySelector('#contact .lead');
  if (intro) {
    intro.textContent = 'Quelques lignes suffisent : la date, le nombre d\'invités, le lieu envisagé et, si vous le souhaitez, votre enveloppe. L\'un des fondateurs étudie votre demande et vous répond sous 24 h.';
  }
  const champMessage = formulaire.querySelector('textarea[name="msg"]');
  if (champMessage && !new URLSearchParams(location.search).get('msg')) {
    champMessage.placeholder = 'Format de l\'événement, horaires, prises de parole prévues, enveloppe indicative, contraintes du lieu...';
  }
  const mention = formulaire.querySelector('.facultatif');
  if (mention) { mention.remove(); }
}

// 3) Pré-remplissage du formulaire depuis les pages prestations ou le configurateur
(function preremplirFormulaire() {
  if (!formulaire) return;
  const params = new URLSearchParams(location.search);
  let backup = null;
  try {
    const brut = sessionStorage.getItem('spectre_config_prefill');
    if (brut) {
      backup = JSON.parse(brut);
      sessionStorage.removeItem('spectre_config_prefill');
    }
  } catch (err) {
    backup = null;
  }

  // N'utiliser le secours sessionStorage que si aucun paramètre explicite n'est dans l'URL
  const depuisUrl = params.has('type') || params.has('invites') || params.has('opt') || params.has('msg');
  const getVal = (cle) => {
    if (params.has(cle)) return params.get(cle) || '';
    if (!depuisUrl && backup && backup[cle]) return String(backup[cle]);
    return '';
  };

  const correspondancesType = {
    'mariage': 'Mariage',
    'entreprise': 'Soirée d\'entreprise',
    'corporate': 'Soirée d\'entreprise',
    'seminaire': 'Soirée d\'entreprise',
    'cocktail': 'Cocktail / inauguration',
    'rallye': 'Rallye',
    'anniversaire': 'Anniversaire',
    'prive': 'Événement privé',
    'privee': 'Événement privé',
    'location': 'Autre',
    'autre': 'Autre'
  };

  const typeBrut = getVal('type');
  const typeParam = typeBrut.toLowerCase();
  const typeChoisi = document.getElementById('type');
  if (typeChoisi && correspondancesType[typeParam]) {
    typeChoisi.value = correspondancesType[typeParam];
  } else if (typeChoisi && Array.from(typeChoisi.options).some(o => o.text === typeBrut)) {
    // Libellé exact venant du formulaire court de la page borne photo
    typeChoisi.value = typeBrut;
  }

  // Date et e-mail : transmis uniquement par sessionStorage (jamais dans l'adresse)
  if (!depuisUrl && backup) {
    const champDate = formulaire.querySelector('input[name="date"]');
    if (champDate && backup.date) champDate.value = String(backup.date);
    const champMail = formulaire.querySelector('input[name="mail"]');
    if (champMail && backup.mail) champMail.value = String(backup.mail);
  }

  // Arrivée depuis le formulaire court de la page borne photo
  if (!depuisUrl && backup && backup.origine === 'photobooth') {
    const demande = document.createElement('input');
    demande.type = 'hidden';
    demande.name = 'demande';
    demande.value = 'Photobooth';
    formulaire.appendChild(demande);
    const intro = document.querySelector('#contact .lead');
    if (intro) {
      intro.textContent = 'Merci ! Nous avons repris vos premières réponses. Complétez votre nom et, si vous le pouvez, le nombre d\'invités et vos horaires : nous vous envoyons votre devis photobooth sous 24 h.';
    }
    const champNom = formulaire.querySelector('input[name="nom"]');
    if (champNom) {
      window.addEventListener('load', () => {
        formulaire.scrollIntoView({ block: 'start' });
        champNom.focus({ preventScroll: true });
      });
    }
  }

  const invitesParam = getVal('invites');
  const selectInvites = formulaire.querySelector('select[name="invites"]');
  if (selectInvites && invitesParam) {
    const optionExiste = Array.from(selectInvites.options).some(o => o.value === invitesParam || o.text === invitesParam);
    if (optionExiste) selectInvites.value = invitesParam;
  }

  const lieuParam = getVal('lieu');
  const champLieu = formulaire.querySelector('input[name="lieu"]');
  if (champLieu && lieuParam) champLieu.value = lieuParam;

  const optParam = getVal('opt');
  if (optParam) {
    const optsDemandees = optParam.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    formulaire.querySelectorAll('input[name="opt"]').forEach(cb => {
      if (optsDemandees.includes(cb.value.toLowerCase())) {
        cb.checked = true;
      }
    });
  }

  const msgParam = getVal('msg');
  const champMsg = formulaire.querySelector('textarea[name="msg"]');
  if (champMsg && msgParam) champMsg.value = msgParam;
})();

// 3 bis) Formulaire court (page borne photo) : envoyé directement en une étape.
// Erreurs expliquées sous chaque champ, réponses gardées en cas de rechargement,
// piège anti-robots (champ caché + envoi trop rapide), remerciement sur place.
const formulaireDispo = document.getElementById('f-dispo');
if (formulaireDispo) {
  const ouverture = Date.now();
  const statut = document.getElementById('ok-dispo');
  const champs = formulaireDispo.querySelectorAll('input[required], input[name="tel"]');
  const erreurs = {
    date: 'Indiquez la date, même approximative.',
    lieu: 'Indiquez la ville pour estimer la livraison.',
    nom: 'Indiquez votre nom.',
    mail: 'Vérifiez l\'adresse e-mail (exemple : nom@exemple.fr).'
  };

  const verifier = function (champ) {
    if (!champ.required) return true;
    const valeur = champ.value.trim();
    let valide = valeur !== '';
    if (valide && champ.type === 'email') {
      valide = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(valeur);
    }
    champ.setAttribute('aria-invalid', valide ? 'false' : 'true');
    const zone = document.getElementById('e-' + champ.name);
    if (zone) zone.textContent = valide ? '' : erreurs[champ.name];
    return valide;
  };

  champs.forEach(function (champ) {
    try {
      const garde = sessionStorage.getItem('spectre_dispo_' + champ.name);
      if (garde && !champ.value) champ.value = garde;
    } catch (err) { /* stockage indisponible */ }
    champ.addEventListener('blur', function () { if (champ.value) verifier(champ); });
    champ.addEventListener('input', function () {
      if (champ.getAttribute('aria-invalid') === 'true') verifier(champ);
      try { sessionStorage.setItem('spectre_dispo_' + champ.name, champ.value); } catch (err) { /* ignoré */ }
    });
  });

  const afficherMerci = function () {
    Array.prototype.forEach.call(formulaireDispo.children, function (el) {
      if (!el.classList.contains('merci') && el.tagName !== 'INPUT') el.style.display = 'none';
    });
    formulaireDispo.querySelector('.merci').hidden = false;
  };

  formulaireDispo.addEventListener('submit', async function (e) {
    e.preventDefault();
    let premier = null;
    formulaireDispo.querySelectorAll('input[required]').forEach(function (champ) {
      if (!verifier(champ) && !premier) premier = champ;
    });
    if (premier) { premier.focus(); return; }

    const d = new FormData(formulaireDispo);
    // Robot probable : champ caché rempli ou envoi en moins de 3 secondes
    if (d.get('site_web') || Date.now() - ouverture < 3000) { afficherMerci(); return; }

    let pageOrigine = location.pathname;
    let provenance = 'Accès direct';
    try {
      pageOrigine = sessionStorage.getItem('spectre_landing') || location.pathname;
      provenance = [sessionStorage.getItem('spectre_utm'), sessionStorage.getItem('spectre_referrer')].filter(Boolean).join(' | ') || 'Accès direct';
    } catch (err) { /* ignoré */ }

    const donnees = {
      access_key: '4581c5c5-a3e4-44a5-bcfe-c6339e5970b7',
      subject: 'Nouvelle demande : Borne photo — disponibilité',
      from_name: 'Spectre Events — Formulaire Web',
      replyto: d.get('mail'),
      'Nom': (d.get('nom') || '').trim(),
      'E-mail': (d.get('mail') || '').trim(),
      'Téléphone': (d.get('tel') || '').trim() || 'Non précisé',
      'Date': d.get('date') || 'Non précisée',
      'Lieu': (d.get('lieu') || '').trim(),
      'Options souhaitées': 'Photobooth',
      'Page d\'entrée': pageOrigine,
      'Source / UTM': provenance
    };

    const bouton = formulaireDispo.querySelector('button[type="submit"]');
    bouton.disabled = true;
    bouton.textContent = 'Envoi en cours…';
    statut.className = 'ok full';
    statut.textContent = '';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      const reponse = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(donnees),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const resultat = await reponse.json();
      if (!resultat.success) throw new Error(resultat.message || 'Erreur');
      try { champs.forEach(function (c) { sessionStorage.removeItem('spectre_dispo_' + c.name); }); } catch (err) { /* ignoré */ }
      afficherMerci();
      // Conversion Google Ads « Envoi de formulaire de lead » (voir js/consentement.js)
      if (typeof window.gtag_report_conversion === 'function') {
        window.gtag_report_conversion();
      }
    } catch (erreur) {
      statut.className = 'ok full erreur';
      statut.textContent = 'L\'envoi n\'a pas abouti. Réessayez, ou écrivez-nous à contact@spectre-events.fr ou au 06 81 33 42 83.';
    } finally {
      bouton.disabled = false;
      bouton.textContent = 'Vérifier la disponibilité';
    }
  });
}

// 4) Soumission asynchrone du formulaire avec Web3Forms
if (formulaire) {
  formulaire.addEventListener('submit', async function (e) {
    e.preventDefault(); // Empêche le rechargement standard de la page

    const d = new FormData(formulaire);

    // Sécurité antispam (Honeypot) : si le champ invisible 'botcheck' est rempli,
    // c'est un automate/robot. On simule un succès sans consommer le quota API.
    if (d.get('botcheck')) {
      message.className = 'ok full succes';
      message.textContent = 'Merci ! Votre demande a bien été transmise.';
      formulaire.reset();
      return;
    }

    // Options cochées (Photobooth, Bar à vinyles...)
    const liste = d.getAll('opt');

    let pageOrigine = location.pathname;
    let provenance = 'Accès direct';
    try {
      pageOrigine = sessionStorage.getItem('spectre_landing') || location.pathname;
      const utm = sessionStorage.getItem('spectre_utm');
      const ref = sessionStorage.getItem('spectre_referrer');
      provenance = [utm, ref].filter(Boolean).join(' | ') || 'Accès direct';
    } catch (err) {
      // Ignoré si sessionStorage indisponible
    }

    // Préparation des données pour l'e-mail de notification
    const donnees = {
      access_key: '4581c5c5-a3e4-44a5-bcfe-c6339e5970b7',
      // Objet : « Borne photo » pour le formulaire de la page borne, sinon le type d'événement
      subject: d.get('demande')
        ? 'Nouvelle demande : ' + d.get('demande') + (d.get('type') ? ' — ' + d.get('type') : '')
        : 'Nouvelle demande de devis : ' + (d.get('type') || 'Événement'),
      from_name: 'Spectre Events — Formulaire Web',
      replyto: d.get('mail'), // Permet de répondre d'un clic au client
      'Nom': (d.get('nom') || '').trim(),
      'E-mail': (d.get('mail') || '').trim(),
      'Téléphone': (d.get('tel') || '').trim() || 'Non précisé',
      'Entreprise': (d.get('societe') || '').trim() || 'Particulier',
      'Type d\'événement': d.get('type') || 'Non précisé',
      'Nombre d\'invités': d.get('invites') || 'Non précisé',
      'Date': d.get('date') || 'Non précisée',
      'Lieu': (d.get('lieu') || '').trim() || 'Non précisé',
      'Options souhaitées': liste.join(', ') || 'Aucune option cochée',
      'Message': (d.get('msg') || '').trim() || 'Aucun message particulier',
      'Page d\'entrée': pageOrigine,
      'Source / UTM': provenance
    };

    const bouton = formulaire.querySelector('button[type="submit"]');
    bouton.disabled = true;
    message.className = 'ok full';
    message.textContent = 'Envoi de votre demande en cours…';

    // Sécurité réseau : timeout de 12 secondes avec AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const reponse = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(donnees),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const resultat = await reponse.json();

      if (resultat.success) {
        // Succès : affichage vert et réinitialisation
        message.className = 'ok full succes';
        message.textContent = 'Merci ! Votre demande a bien été envoyée, nous vous répondrons sous 24 h avec un devis personnalisé.';
        formulaire.reset();
        // Conversion Google Ads « Envoi de formulaire de lead » (voir js/consentement.js)
        if (typeof window.gtag_report_conversion === 'function') {
          window.gtag_report_conversion();
        }
      } else {
        throw new Error(resultat.message || 'Erreur lors de la transmission');
      }
    } catch (erreur) {
      // Erreur : affichage rouge et recours par e-mail direct
      message.className = 'ok full erreur';
      message.textContent = 'Une erreur est survenue lors de l\'envoi. Vous pouvez nous écrire directement à contact@spectre-events.fr ou nous joindre au 06 81 33 42 83.';
    } finally {
      bouton.disabled = false; // Réactivation du bouton
    }
  });
}

// 5) Photos de section (page borne photo) : la photo n'est peinte en fond du
// cadre (--photo, voir .photo-section dans style.css) qu'une fois l'image
// chargée. Le fond reprend l'image déjà en cache, sans second téléchargement,
// et le chargement différé (loading="lazy") de l'image reste effectif.
document.querySelectorAll('.photo-section img').forEach(img => {
  const peindreFond = () => {
    img.closest('.photo-section').style.setProperty('--photo', 'url("' + (img.currentSrc || img.src) + '")');
  };
  if (img.complete && img.naturalWidth) {
    peindreFond();
  } else {
    img.addEventListener('load', peindreFond, { once: true });
  }
});
