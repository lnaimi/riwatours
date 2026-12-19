# Morocco Riwa Tours — site statique + dashboard

Site léger (HTML/CSS/JS, sans framework, sans base de données) en **français, anglais et espagnol**, prévu pour **GitHub Pages**.
Tout le contenu se trouve dans des fichiers texte JSON, modifiables depuis le dashboard `/admin/`.

## Structure

```
index.html          Accueil
circuits.html       Liste des circuits (filtres catégorie / durée)
circuit.html?id=…   Fiche circuit + demande de réservation
a-propos.html       À propos
contact.html        Contact
admin/              Dashboard protégé par mot de passe
data/site.json      Textes FR/EN/ES, coordonnées, images du site
data/tours.json     Circuits
data/admin.json     Empreinte SHA-256 du mot de passe du dashboard
assets/css, assets/js
```

## Mise en ligne sur GitHub Pages

1. Créez un dépôt sur GitHub (ex. `riwatours`) et envoyez-y tout le dossier (le fichier `MOT-DE-PASSE-INITIAL.txt` est exclu par `.gitignore`).
2. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site sera disponible sur `https://<votre-compte>.github.io/riwatours/` et le dashboard sur `…/riwatours/admin/`.

## Dashboard

- **Mot de passe initial** : dans le fichier local `MOT-DE-PASSE-INITIAL.txt` (non publié). Changez-le dès la première connexion (onglet *Mot de passe*), puis supprimez ce fichier.
- **Connexion GitHub** (une fois par appareil) : créez un *fine-grained personal access token* limité au dépôt du site avec la permission **Contents : Read and write**, puis collez-le dans l'onglet *Connexion GitHub*. Le jeton reste dans le navigateur.
- Modifiez circuits, textes, coordonnées et images, puis cliquez sur **Publier** : le dashboard commit `data/*.json` et le site se met à jour en 1 à 2 minutes.
- Sans jeton, les boutons *Télécharger site.json / tours.json* permettent de remplacer les fichiers à la main sur GitHub.

### À savoir sur la sécurité

GitHub Pages ne sert que des fichiers publics : le mot de passe protège l'accès à l'interface, mais `data/*.json` reste lisible par tous (ce sont les données du site public, donc rien de secret). **Ce qui empêche réellement quelqu'un de modifier le site, c'est le jeton GitHub**, qui n'est jamais publié. Choisissez un mot de passe long et ne partagez pas le jeton.

## Formulaires (réservation et contact)

- **WhatsApp** : ouvre une conversation pré-remplie avec tous les détails.
- **E-mail** : envoi via [FormSubmit](https://formsubmit.co) vers l'adresse « qui reçoit les formulaires ». Au **premier** envoi, FormSubmit envoie un e-mail d'activation à cette adresse : cliquez sur le lien pour activer la réception.

Aucun paiement en ligne n'est pris.

## Images

Les images viennent d'Unsplash (licence libre). Pour utiliser vos propres photos, ajoutez-les dans `assets/img/` du dépôt et indiquez `assets/img/nom.jpg` dans le dashboard.

## Tester en local

```powershell
python -m http.server 8080
```

Puis ouvrez http://localhost:8080 (les fichiers JSON ne se chargent pas en ouvrant directement `index.html` depuis le disque).
