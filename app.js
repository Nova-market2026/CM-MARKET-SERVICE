// je mets mes clés ici
const SUPABASE_URL = "https://afmxggcqfeoptryyfzar.supabase.co";
const SUPABASE_KEY = "sb_publishable_bCPuuzqmy5CA8Wbps6snnw_rNWNuiGV";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- BASCULER ENTRE LES 2 FORMULAIRES ---
function voirForm(choix) {
  let formIns = document.getElementById('form-inscription');
  let formCon = document.getElementById('form-connexion');
  let boutons = document.querySelectorAll('.btn-choix');
  if (choix === 'inscription') {
    formIns.style.display = 'block'; formCon.style.display = 'none';
    boutons[0].classList.add('actif'); boutons[1].classList.remove('actif');
  } else {
    formIns.style.display = 'none'; formCon.style.display = 'block';
    boutons[0].classList.remove('actif'); boutons[1].classList.add('actif');
  }
}

// --- CRÉER UN COMPTE ---
async function inscrire() {
  let nom = document.getElementById('nom-inscription').value;
  let tel = document.getElementById('tel-inscription').value;
  let ecole = document.getElementById('ecole-inscription').value;
  let mdp = document.getElementById('mdp-inscription').value;
  let role = document.getElementById('role-inscription').value;
  let msg = document.getElementById('message-inscription');

  if (!nom || !tel || !mdp) { msg.style.color = "red"; msg.innerText = "Remplis nom, téléphone et mot de passe"; return; }
  if (mdp.length < 6) { msg.style.color = "red"; msg.innerText = "Mot de passe trop court, mets 6 chiffres minimum"; return; }

  msg.style.color = "green"; msg.innerText = "Création en cours... attends";
  let fauxEmail = tel + "@cmmarketservice.com";

  let { data, error } = await supabaseClient.auth.signUp({
    email: fauxEmail, password: mdp,
    options: { data: { nom: nom, telephone: tel, ecole: ecole, role: role } }
  });

  if (error) { msg.style.color = "red"; msg.innerText = "Erreur : " + error.message; return; }

  // --- ÉCRIT DANS utilisateurs AVEC LES BONS NOMS ---
  // je ne met PAS 'id',je laisse Supabase mettre 1, 2, 3 tout seul
  // je met 'user_id' pour le UUID, et '"rôle"' avec accent
  if (data.user) {
    let { error: erreurTable } = await supabaseClient.from('utilisateurs').insert([{
      user_id: data.user.id,
      nom: nom,
      telephone: tel,
      ecole: ecole,
      "rôle": role
    }]);
    if (erreurTable) console.log("Erreur table utilisateurs:", erreurTable.message);
  }

  msg.style.color = "green"; msg.innerText = "Compte créé ! Redirection...";
  setTimeout(() => { window.location.href = "mon-compte.html"; }, 1000);
}

// --- SE CONNECTER ---
async function connecter() {
  let tel = document.getElementById('tel-connexion').value;
  let mdp = document.getElementById('mdp-connexion').value;
  let msg = document.getElementById('message-connexion');
  if (!tel || !mdp) { msg.innerText = "Remplis téléphone et mot de passe"; return; }
  msg.style.color = "green"; msg.innerText = "Connexion en cours... attends";
  let fauxEmail = tel + "@cmmarketservice.com";
  let { data, error } = await supabaseClient.auth.signInWithPassword({ email: fauxEmail, password: mdp });
  if (error) { msg.style.color = "red"; msg.innerText = "Erreur : " + error.message; }
  else { msg.style.color = "green"; msg.innerText = "Connecté !"; setTimeout(() => { window.location.href = "mon-compte.html"; }, 800); }
}

// --- VÉRIFIER SI ON EST CONNECTÉ ---
async function verifierConnexion() {
  let { data } = await supabaseClient.auth.getSession();
  let utilisateur = data.session?.user;
  let zoneNom = document.getElementById('nom-utilisateur-affiche');
  if (zoneNom && utilisateur) {
    let tel = utilisateur.email.replace('@cmmarketservice.com', '');
    zoneNom.innerText = "Connecté : " + tel;
  }
}
verifierConnexion();

let btnDeco = document.getElementById('btn-deconnexion');
if (btnDeco) {
  btnDeco.addEventListener('click', async function() {
    await supabaseClient.auth.signOut();
    window.location.href = "compte.html";
  });
}

// --- PAGE PUBLIER ---
function choisir(type) {
  let formArtisan = document.getElementById('form-artisan');
  let formAnnonce = document.getElementById('form-annonce');
  let boutons = document.querySelectorAll('.btn-choix');
  if (type === 'artisan') {
    formArtisan.style.display = "block"; formAnnonce.style.display = "none";
    boutons[0].classList.add('actif'); boutons[1].classList.remove('actif');
  } else {
    formArtisan.style.display = "none"; formAnnonce.style.display = "block";
    boutons[0].classList.remove('actif'); boutons[1].classList.add('actif');
  }
}

async function verifierPagePublier() {
  if (!document.getElementById('pas-connecte') && !document.getElementById('bloc-pas-connecte')) return;
  let { data } = await supabaseClient.auth.getSession();
  let user = data.session?.user;
  let blocPasConnecte = document.getElementById('pas-connecte') || document.getElementById('bloc-pas-connecte');
  let zonePublier = document.getElementById('zone-publier') || document.getElementById('bloc-formulaire');
  let msg = document.getElementById('message-publier');
  if (user) {
    let tel = user.email.replace('@cmmarketservice.com', '');
    if (msg) msg.innerText = "Connecté : " + tel + " - Tu peux publier !";
    if (blocPasConnecte) blocPasConnecte.style.display = "none";
    if (zonePublier) zonePublier.style.display = "block";
    let telArtisan = document.getElementById('tel-artisan'); if (telArtisan) telArtisan.value = tel;
    let telAnnonce = document.getElementById('tel-annonce'); if (telAnnonce) telAnnonce.value = tel;
  } else {
    if (msg) msg.innerText = "Tu dois être connecté pour publier";
    if (blocPasConnecte) blocPasConnecte.style.display = "block";
    if (zonePublier) zonePublier.style.display = "none";
  }
}
verifierPagePublier();

// --- FONCTION POUR ENVOYER UNE PHOTO ---
async function envoyerPhoto(fichier) {
  if (!fichier) return "";
  let nomFichier = Date.now() + "-" + fichier.name.replace(/[^a-zA-Z0-9.]/g, '');
  let { error } = await supabaseClient.storage.from('photos').upload(nomFichier, fichier);
  if (error) { console.log("Erreur photo:", error.message); return ""; }
  let { data } = supabaseClient.storage.from('photos').getPublicUrl(nomFichier);
  return data.publicUrl;
}

// --- PUBLIER ARTISAN AVEC PHOTO ---
async function publierArtisan() {
  let nom = document.getElementById('nom-artisan').value;
  let metier = document.getElementById('metier-artisan').value;
  let quartier = document.getElementById('quartier-artisan').value;
  let prix = document.getElementById('prix-artisan').value;
  let tel = document.getElementById('tel-artisan').value;
  let desc = document.getElementById('desc-artisan').value;
  let fichier = document.getElementById('photo-artisan') ? document.getElementById('photo-artisan').files[0] : null;
  if (!nom || !prix) { alert("Remplis ton nom et ton prix"); return; }
  let { data: sessionData } = await supabaseClient.auth.getSession();
  let userId = sessionData.session?.user?.id;
  let urlPhoto = await envoyerPhoto(fichier);
  let { error } = await supabaseClient.from('artisans').insert([{
    user_id: userId, nom_complet: nom, nom: nom, metier: metier,
    quartier: quartier, ville: quartier,
    telephone_whatsapp: tel, telephone: tel,
    prix_de_base: parseInt(prix), prix: parseInt(prix),
    description: desc, disponible: true, photo: urlPhoto
  }]);
  if (error) { alert("Erreur : " + error.message); }
  else { alert("Bravo " + nom + " ! Ton profil artisan est publié avec photo !"); window.location.href = "index.html"; }
}

// --- PUBLIER ANNONCE AVEC PHOTO ---
async function publierAnnonce() {
  let nom = document.getElementById('nom-annonce').value;
  let titre = document.getElementById('titre-annonce').value;
  let categorie = document.getElementById('categorie-annonce').value;
  let prix = document.getElementById('prix-annonce').value;
  let quartier = document.getElementById('quartier-annonce').value;
  let tel = document.getElementById('tel-annonce').value;
  let desc = document.getElementById('desc-annonce').value;
  let fichier = document.getElementById('photo-annonce') ? document.getElementById('photo-annonce').files[0] : null;
  if (!titre || !prix) { alert("Remplis le titre et le prix"); return; }
  let { data: sessionData } = await supabaseClient.auth.getSession();
  let userId = sessionData.session?.user?.id;
  let urlPhoto = await envoyerPhoto(fichier);
  let { error } = await supabaseClient.from('annonces').insert([{
    user_id: userId, nom: nom, titre: titre, categorie: categorie,
    prix: parseInt(prix), quartier: quartier, ville: quartier,
    telephone_vendeur: tel, telephone: tel,
    description: desc, statut: 'disponible', photo: urlPhoto
  }]);
  if (error) { alert("Erreur : " + error.message); }
  else { alert("Bravo ! Ton annonce '" + titre + "' est publiée avec photo !"); window.location.href = "index.html"; }
}

// --- AFFICHER SUR L'ACCUEIL AVEC PHOTO + LIEN DÉTAILS ---
async function chargerAccueil() {
  if (!document.getElementById('liste-annonces')) return;
  let { data: annonces } = await supabaseClient.from('annonces').select('*').order('created_at', { ascending: false }).limit(10);
  let zoneAnnonces = document.getElementById('liste-annonces');
  if (annonces && annonces.length > 0) {
    zoneAnnonces.innerHTML = "";
    annonces.forEach(a => {
      let photoHTML = a.photo ? `<img src="${a.photo}" style="width:100%; height:200px; object-fit:cover; border-radius:10px;">` : `<div style="background:#eee; padding:30px; text-align:center; border-radius:10px;">📷 Pas de photo</div>`;
      let telClean = (a.telephone_vendeur || a.telephone || '').replace(/[^0-9]/g, '');
      zoneAnnonces.innerHTML += `
        <div class="avis-box">
          ${photoHTML}
          <h3>${a.titre}</h3>
          <p><b>${a.prix} FCFA</b> - ${a.quartier || a.ville || ''}</p>
          <p>${a.description || ''}</p>
          <p>📞 ${a.telephone_vendeur || a.telephone || ''} - 👤 ${a.nom || ''}</p>
          <a href="détails-annonce.html?id=${a.id}" class="btn" style="display:block; text-align:center; background:#333;">Voir les détails</a>
          <a href="https://wa.me/229${telClean}" class="btn" style="display:block; text-align:center; margin-top:5px;">Contacter sur WhatsApp</a>
        </div>`;
    });
  } else {
    zoneAnnonces.innerHTML = "<p style='text-align:center;'>Aucune annonce pour le moment. Sois le premier à publier !</p>";
  }

  let { data: artisans } = await supabaseClient.from('artisans').select('*').order('created_at', { ascending: false }).limit(10);
  let zoneArtisans = document.getElementById('liste-artisans');
  if (artisans && artisans.length > 0) {
    zoneArtisans.innerHTML = "";
    artisans.forEach(ar => {
      let photoHTML = ar.photo ? `<img src="${ar.photo}" style="width:100%; height:200px; object-fit:cover; border-radius:10px;">` : `<div style="background:#eee; padding:30px; text-align:center; border-radius:10px;">👤 Pas de photo</div>`;
      let telClean = (ar.telephone_whatsapp || ar.telephone || '').replace(/[^0-9]/g, '');
      zoneArtisans.innerHTML += `
        <div class="avis-box">
          ${photoHTML}
          <h3>${ar.nom_complet || ar.nom} - ${ar.metier}</h3>
          <p><b>${ar.prix_de_base || ar.prix} FCFA</b> - ${ar.quartier || ar.ville || ''}</p>
          <p>${ar.description || ''}</p>
          <p>📞 ${ar.telephone_whatsapp || ar.telephone || ''}</p>
          <a href="profil-artisans.html?id=${ar.id}" class="btn" style="display:block; text-align:center; background:#333;">Voir le profil</a>
          <a href="https://wa.me/229${telClean}" class="btn" style="display:block; text-align:center; margin-top:5px;">Contacter sur WhatsApp</a>
        </div>`;
    });
  } else {
    zoneArtisans.innerHTML = "<p style='text-align:center;'>Aucun artisan pour le moment.</p>";
  }
}
chargerAccueil();
// --- PAGE DÉTAILS ANNONCE - ---
async function chargerDétailsAnnonce() {
  let zone = document.getElementById('détails-annonce');
  if (!zone) return;
  let id = new URLSearchParams(window.location.search).get('id');
  console.log("ID dans l'URL :", id);

  if (!id) {
    zone.innerHTML = "<p>Pas d'ID dans l'URL. Retourne sur l'Accueil et clique sur 'Voir les détails'.</p>";
    return;
  }

  let { data: a, error } = await supabaseClient.from('annonces').select('*').eq('id', id).maybeSingle();

  if (error) {
    zone.innerHTML = "<p>Erreur Supabase : " + error.message + "</p>";
    return;
  }
  if (!a) {
    zone.innerHTML = "<p>Annonce introuvable pour l'ID " + id + ". Vérifie dans la base si elle existe encore.</p>";
    return;
  }

  let telClean = (a.telephone_vendeur || a.telephone || '').replace(/[^0-9]/g, '');

// --- ON NETTOIE LE NUMÉRO UNE SEULE FOIS ---
// Si le numéro est déjà 2290192476289, on enlève le 229 pour repartir de 0192476289
if (telClean.startsWith('229')) telClean = telClean.slice(3);
// Si le numéro est 92476289 (sans le 01), on rajoute le 01
if (telClean.length === 8) telClean = '01' + telClean;

// Pour Appeler : on GARDE le 01 -> +2290192476289
let telAppel = '+229' + telClean;
// Pour WhatsApp : on GARDE le 01 -> 2290192476289, sans le +
let telWa = '229' + telClean;

zone.innerHTML = `
${a.photo ? `<img src="${a.photo}" style="width:100%; border-radius:10px;">` : '<p>📷 pas de photo</p>'}
<h2>${a.titre}</h2>
<p><b>${a.prix} FCFA</b> - ${a.quartier || a.ville ||''} - ${a.categorie || ''}</p>
<p>${a.description || ''}</p>
<p>👤 Vendeur : ${a.nom || a.nom_vendeur || ''}</p>
<p>📞 ${a.telephone_vendeur || a.telephone || ''}</p>
<a href="tel:${telAppel}" class="btn" style="background:blue; display:block; text-align:center;">📞 Appeler</a>
<a href="https://wa.me/${telWa}" class="btn" style="background:green; display:block; text-align:center; margin-top:10px;">💬 WhatsApp</a>
`;
  
}
chargerDétailsAnnonce();

// --- PAGE PROFIL ARTISANS ----
async function chargerProfilArtisans() {
  let zone = document.getElementById('detail-artisans');
  if (!zone) return;
  let id = new URLSearchParams(window.location.search).get('id');
  if (!id) { zone.innerHTML = "<p>Pas d'ID dans l'URL.</p>"; return; }

  let { data: ar, error } = await supabaseClient.from('artisans').select('*').eq('id', id).maybeSingle();
  if (error) { zone.innerHTML = "<p>Erreur : " + error.message + "</p>"; return; }
  if (!ar) { zone.innerHTML = "<p>Artisan introuvable pour l'ID " + id + "</p>"; return; }

  let telClean = (ar.telephone_whatsapp || ar.telephone || '').replace(/[^0-9]/g, '');
  zone.innerHTML = `
    ${ar.photo ? `<img src="${ar.photo}" style="width:100%; border-radius:10px;">` : '<p>👤 Pas de photo</p>'}
    <h2>${ar.nom_complet || ar.nom}</h2>
    <p><b>Métier :</b> ${ar.metier}</p>
    <p><b>Prix :</b> ${ar.prix_de_base || ar.prix} FCFA</p>
    <p><b>Quartier :</b> ${ar.quartier || ar.ville || ''}</p>
    <p>${ar.description || ''}</p>
    <p>📞 ${ar.telephone_whatsapp || ar.telephone || ''}</p>
    <p>✅ ${ar.disponible ? 'Disponible' : 'Non disponible'}</p>
    <a href="https://wa.me/229${telClean}" class="btn" style="display:block; text-align:center;">Contacter sur WhatsApp</a>
  `;
}
chargerProfilArtisans();
// --- PAGE MON COMPTE : CHARGER MES INFOS ---
async function chargerMonCompte() {
  // Si on n'est pas sur mon-compte.html, on s'arrête
  if (!document.getElementById('mon-nom')) return;

  let { data } = await supabaseClient.auth.getSession();
  let user = data.session?.user;
  if (!user) { window.location.href = "compte.html"; return; }

  // 1. On va chercher dans utilisateurs avec user_id (le UUID)
  let { data: profil } = await supabaseClient.from('utilisateurs').select('*').eq('user_id', user.id).maybeSingle();

  if (profil) {
    document.getElementById('mon-nom').innerText = profil.nom || 'Sans nom';
    document.getElementById('mon-telephone').innerText = "📞 " + (profil.telephone || '');
    document.getElementById('mon-ecole').innerText = "📍 " + (profil.ecole || '');
    document.getElementById('mon-role').innerText = profil["rôle"] || profil.role || 'Client';
    if (profil.photo_profil) document.getElementById('ma-photo').src = profil.photo_profil;

    // On remplit le formulaire de modification avec les mêmes valeurs
    document.getElementById('modif-nom').value = profil.nom || '';
    document.getElementById('modif-tel').value = profil.telephone || '';
    document.getElementById('modif-ecole').value = profil.ecole || '';
  } else {
    // Si pas encore dans utilisateurs (ancien compte), on affiche au moins le téléphone
    let tel = user.email.replace('@cmmarketservice.com', '');
    document.getElementById('mon-nom').innerText = "Utilisateur";
    document.getElementById('mon-telephone').innerText = "📞 " + tel;
  }

  // 2. Mes annonces (celles où user_id = moi)
  let { data: mesAnnonces } = await supabaseClient.from('annonces').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  let zoneAnnonces = document.getElementById('mes-annonces');
  if (mesAnnonces && mesAnnonces.length > 0) {
    zoneAnnonces.innerHTML = "";
    mesAnnonces.forEach(a => {
      zoneAnnonces.innerHTML += `
        <div class="avis-box">
          ${a.photo ? `<img src="${a.photo}" style="width:100%; height:150px; object-fit:cover; border-radius:10px;">` : ''}
          <h3>${a.titre} - ${a.prix} FCFA</h3>
          <p>${a.quartier || ''} - ${a.description || ''}</p>
          <a href="détails-annonce.html?id=${a.id}" class="btn" style="display:block; text-align:center; background:#333;">Voir</a>
        </div>`;
    });
  } else {
    zoneAnnonces.innerHTML = "<p style='text-align:center;'>Tu n'as pas encore publié d'annonce.</p>";
  }

  // 3. Mes profil artisans
  let { data: mesArtisans } = await supabaseClient.from('artisans').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  let zoneArtisans = document.getElementById('mes-artisans');
  let blocArtisan = document.getElementById('mon-profil-artisans');
  if (mesArtisans && mesArtisans.length > 0) {
    let premier = mesArtisans[0];
    blocArtisan.style.display = "block";
    document.getElementById('mon-metier').innerText = premier.metier || '-';
    document.getElementById('mon-quartier-artisan').innerText = premier.quartier || '-';
    document.getElementById('mon-prix').innerText = premier.prix_de_base || premier.prix || '-';
    document.getElementById('lien-mon-profil-artisans').href = "profil-artisans.html?id=" + premier.id;
        // --- MA NOTE MOYENNE ---
    let { data: mesAvis } = await supabaseClient.from('avis_rtisans').select('note').eq('artisan_id', premier.id);
    if (mesAvis && mesAvis.length > 0) {7
      let total = 0; mesAvis.forEach(a => total += a.note);
      let moyenne = (total / mesAvis.length).toFixed(1);
      document.getElementById('ma-note-moyenne').innerText = moyenne + " / 5 ⭐ (" + mesAvis.length + " avis)";
    } else {
      document.getElementById('ma-note-moyenne').innerText = "Pas encore d'avis";
    }

    zoneArtisans.innerHTML = "";
    mesArtisans.forEach(ar => {
      zoneArtisans.innerHTML += `
        <div class="avis-box">
          ${ar.photo ? `<img src="${ar.photo}" style="width:100%; height:150px; object-fit:cover; border-radius:10px;">` : ''}
          <h3>${ar.nom_complet || ar.nom} - ${ar.metier}</h3>
          <p>${ar.prix_de_base || ar.prix} FCFA - ${ar.quartier || ''}</p>
          <a href="profil-artisans.html?id=${ar.id}" class="btn" style="display:block; text-align:center; background:#333;">Voir mon profil public</a>
        </div>`;
    });
  } else {
    zoneArtisans.innerHTML = "<p style='text-align:center;'>Tu n'as pas encore créé de profil artisan.</p>";
  }
}
chargerMonCompte();

// --- AFFICHER LE FORMULAIRE DE MODIFICATION ---
function afficherFormModif() {
  let f = document.getElementById('form-modif');
  f.style.display = f.style.display === "none" ? "block" : "none";
}

// --- ENREGISTRER LES MODIFICATIONS ---
async function enregistrerModif() {
  let { data } = await supabaseClient.auth.getSession();
  let user = data.session?.user;
  if (!user) return;

  let nouveauNom = document.getElementById('modif-nom').value;
  let nouveauTel = document.getElementById('modif-tel').value;
  let nouvelleEcole = document.getElementById('modif-ecole').value;
  let fichier = document.getElementById('modif-photo').files[0];
  let msg = document.getElementById('message-modif');
  msg.innerText = "Enregistrement...";

  let nouvellePhoto = null;
  if (fichier) {
    nouvellePhoto = await envoyerPhoto(fichier);
  }

  let aMettreAJour = { nom: nouveauNom, telephone: nouveauTel, ecole: nouvelleEcole };
  if (nouvellePhoto) aMettreAJour.photo_profil = nouvellePhoto;

  let { error } = await supabaseClient.from('utilisateurs').update(aMettreAJour).eq('user_id', user.id);

  if (error) { msg.style.color = "red"; msg.innerText = "Erreur : " + error.message; }
  else { msg.style.color = "green"; msg.innerText = "✅ Profil modifié !"; setTimeout(() => { window.location.reload(); }, 800); }
}

// --- SE DÉCONNECTER ---
async function deconnecter() {
  await supabaseClient.auth.signOut();
  window.location.href = "compte.html";
}
// --- AFFICHER LES AVIS D'UN ARTISAN - AVEC MES VRAIES COLONNES ---
async function chargerAvisArtisan() {
  let zone = document.getElementById('liste-avis');
  if (!zone) return;
  let artisanId = new URLSearchParams(window.location.search).get('id');
  if (!artisanId) return;

  // artisan_id est un int8.
  let artisanIdNombre = parseInt(artisanId);

  let { data: avis, error } = await supabaseClient.from('avis_artisans').select('*').eq('artisan_id', artisanIdNombre).order('created_at', { ascending: false });

  if (error) { zone.innerHTML = "<p>Erreur avis : " + error.message + "</p>"; return; }

  if (avis && avis.length > 0) {
    let total = 0;
    avis.forEach(a => total += a.note || 5);
    let moyenne = (total / avis.length).toFixed(1);
    zone.innerHTML = `<p style="text-align:center;"><b>Moyenne : ${moyenne} / 5 ⭐ (${avis.length} avis)</b></p>`;
    avis.forEach(a => {
      let etoiles = "⭐".repeat(a.note || 5);
      zone.innerHTML += `
        <div class="avis-box">
          <p><b>${a.nom_client || 'Client'}</b> - ${etoiles}</p>
          <p>${a.commentaire || ''}</p>
        </div>`;
    });
  } else {
    zone.innerHTML = "<p style='text-align:center;'>Pas encore d'avis. Sois le premier !</p>";
  }
}
chargerAvisArtisan();

// --- ENVOYER UN AVIS - AVEC MES VRAIES COLONNES ---
async function envoyerAvis() {
  let artisanId = new URLSearchParams(window.location.search).get('id');
  let nom = document.getElementById('nom-avis').value;
  let note = document.getElementById('note-avis').value;
  let commentaire = document.getElementById('commentaire-avis').value;
  let msg = document.getElementById('message-avis');

  if (!nom || !commentaire) { msg.innerText = "Remplis ton nom et ton commentaire"; return; }

  let { error } = await supabaseClient.from('avis_artisans').insert([{
    artisan_id: parseInt(artisanId),
    nom_client: nom,
    note: parseInt(note),
    commentaire: commentaire
  }]);

  if (error) { msg.style.color = "red"; msg.innerText = "Erreur : " + error.message; }
  else { msg.style.color = "green"; msg.innerText = "✅ Merci pour ton avis !"; setTimeout(() => { window.location.reload(); }, 800); }
}
// --- RECHERCHE GLOBALE : ANNONCES + ARTISANS ---
async function rechercherGlobal() {
  let mot = document.getElementById('recherche-mot').value.trim().toLowerCase();
  let quartier = document.getElementById('recherche-quartier').value.trim().toLowerCase();

  let zoneAnnonces = document.getElementById('resultats-annonces');
  let zoneArtisans = document.getElementById('resultats-artisans');
  if (!zoneAnnonces && !zoneArtisans) return;

  if (zoneAnnonces) zoneAnnonces.innerHTML = "<p style='text-align:center;'>Recherche...</p>";
  if (zoneArtisans) zoneArtisans.innerHTML = "<p style='text-align:center;'>Recherche...</p>";

  // 1. ON CHERCHE DANS ANNONCES
  let { data: annonces } = await supabaseClient.from('annonces').select('*').order('created_at', { ascending: false });
  let annoncesFiltrees = (annonces || []).filter(a => {
    let texte = ((a.titre || '') + ' ' + (a.categorie || '') + ' ' + (a.description || '') + ' ' + (a.quartier || '')).toLowerCase();
    let okMot = !mot || texte.includes(mot);
    let okQuartier = !quartier || texte.includes(quartier);
    return okMot && okQuartier;
  });

  if (zoneAnnonces) {
    if (annoncesFiltrees.length > 0) {
      zoneAnnonces.innerHTML = "";
      annoncesFiltrees.forEach(a => {
        let photo = a.photo ? `<img src="${a.photo}" style="width:100%; height:150px; object-fit:cover; border-radius:10px;">` : '';
        zoneAnnonces.innerHTML += `
          <div class="avis-box">
            ${photo}
            <h3>${a.titre} - ${a.prix} FCFA</h3>
            <p>📍 ${a.quartier || ''} - ${a.categorie || ''}</p>
            <a href="details-annonce.html?id=${a.id}" class="btn" style="display:block; text-align:center;">Voir les détails</a>
          </div>`;
      });
    } else {
      zoneAnnonces.innerHTML = "<p style='text-align:center;'>Aucune annonce trouvée pour '" + mot + "' à '" + quartier + "'</p>";
    }
  }

  // 2. ON CHERCHE DANS ARTISANS
  let { data: artisans } = await supabaseClient.from('artisans').select('*').order('created_at', { ascending: false });
  let artisansFiltres = (artisans || []).filter(ar => {
    let texte = ((ar.nom_complet || ar.nom || '') + ' ' + (ar.metier || '') + ' ' + (ar.description || '') + ' ' + (ar.quartier || '')).toLowerCase();
    let okMot = !mot || texte.includes(mot);
    let okQuartier = !quartier || texte.includes(quartier);
    return okMot && okQuartier;
  });

  if (zoneArtisans) {
    if (artisansFiltres.length > 0) {
      zoneArtisans.innerHTML = "";
      artisansFiltres.forEach(ar => {
        let photo = ar.photo ? `<img src="${ar.photo}" style="width:100%; height:150px; object-fit:cover; border-radius:10px;">` : '';
        let telPropre = (ar.telephone_whatsapp || ar.telephone || '').replace(/[^0-9]/g, '');
        if (telPropre.startsWith('01')) telPropre = '229' + telPropre;
        let lienWa = "https://wa.me/" + telPropre;
        zoneArtisans.innerHTML += `
          <div class="avis-box">
            ${photo}
            <h3>${ar.nom_complet || ar.nom} - ${ar.metier}</h3>
            <p>📍 ${ar.quartier || ''} - ${ar.prix_de_base || ar.prix} FCFA</p>
            <a href="profil-artisans.html?id=${ar.id}" class="btn" style="display:block; text-align:center; background:#333;">Voir le profil</a>
            <a href="${lienWa}" class="btn" style="display:block; text-align:center; background:green; margin-top:5px;">💬 Discuter sur WhatsApp</a>
          </div>`;
      });
    } else {
      zoneArtisans.innerHTML = "<p style='text-align:center;'>Aucun artisan trouvé pour '" + mot + "' à '" + quartier + "'</p>";
    }
  }
}
// --- CHARGER TOUS LES ARTISANS ---
async function chargerArtisans() {
  let zone = document.getElementById('liste-artisans');
  if (!zone) return;

  // On prend les filtres et on les met en minuscule pour comparer
  let metierFiltre = (document.getElementById('filtre-metier')?.value || "").toLowerCase().trim();
  let quartierFiltre = (document.getElementById('filtre-quartier')?.value || "").toLowerCase().trim();

  zone.innerHTML = "<p style='text-align:center;'>Chargement...</p>";

  let { data: artisans, error } = await supabaseClient.from('artisans').select('*').order('created_at', { ascending: false });

  if (error) { zone.innerHTML = "<p>Erreur : " + error.message + "</p>"; return; }

  // On filtre en minuscule des 2 côtés, comme ça plombier = Plombier = PLOMBIER
  let filtres = (artisans || []).filter(ar => {
    let metierBase = (ar.metier || "").toLowerCase();
    let quartierBase = (ar.quartier || "").toLowerCase();
    let okMetier = !metierFiltre || metierBase.includes(metierFiltre);
    let okQuartier = !quartierFiltre || quartierBase.includes(quartierFiltre);
    return okMetier && okQuartier;
  });

  if (filtres.length === 0) {
    zone.innerHTML = "<p style='text-align:center;'>Aucun artisan trouvé pour ce métier / quartier.<br>Essaye 'Tous les métiers' + 'Tous les quartiers'.</p>";
    return;
  }

  zone.innerHTML = "";
  filtres.forEach(ar => {
    let photo = ar.photo ? `<img src="${ar.photo}" style="width:100%; height:150px; object-fit:cover; border-radius:10px;">` : '';
    let telPropre = (ar.telephone_whatsapp || ar.telephone || '').replace(/[^0-9]/g, '');
    if (telPropre.startsWith('01')) telPropre = '229' + telPropre;
    let lienWa = "https://wa.me/" + telPropre;

    zone.innerHTML += `
      <div class="avis-box">
        ${photo}
        <h3>${ar.nom_complet || ar.nom} - ${ar.metier}</h3>
        <p>📍 ${ar.quartier || ''} - ${ar.prix_de_base || ar.prix} FCFA</p>
        <a href="profil-artisans.html?id=${ar.id}" class="btn" style="display:block; text-align:center;">Voir le profil</a>
        <a href="${lienWa}" class="btn" style="display:block; text-align:center; background:green; margin-top:5px;">💬 Discuter sur WhatsApp</a>
      </div>`;
  });
}

// Pour que l'ancien bouton filtrer() marche aussi, au cas où il seras ailleurs
function filtrer() {
  chargerArtisans();
}
function filtrerArtisans() {
  chargerArtisans();
}
