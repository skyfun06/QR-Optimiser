# ScanAvis : nouveau dashboard du commerçant

Tu refais la page `app/(dashboard)/business/[businessId]/page.tsx`.
La maquette validée est dans `design/dashboard/maquette.html`. Lis son code source : mise en page, tailles, couleurs et textes viennent de là. C'est un prototype avec des données inventées, n'en copie ni les chiffres ni la logique.

Trois parties à faire dans l'ordre, un commit et un push par partie. La partie 4 est à ne pas coder pour l'instant. Pas de code avant ma validation du plan.

## Étape 0 : audit, sans rien modifier

1. Lis `AGENTS.md`, puis la page actuelle, `feedbacks/page.tsx`, `components/dashboard-header.tsx`, `lib/export.ts` et `lib/vendeur-prospection.ts`.
2. Fais `git status` et `git diff --ignore-space-at-eol --stat`. Il y a une quarantaine de fichiers modifiés et non commités, dont la page du dashboard, des pages légales et `db/migrations/0017_plaques.sql`, qui semble vidé en local. Résume-les simplement et demande-moi quoi en faire. **Ne les mélange jamais avec tes commits, ne les annule pas et ne fais pas de `git add .`.** Comme la page du dashboard en fait partie, on règle ce point avant de commencer.
3. Vérifie comment les raisons (attente, accueil, qualité, prix, autre) sont enregistrées dans `feedback.message`, en français et en anglais.
4. Donne-moi un plan court, puis attends mon accord.

## Règles

- Fond `#0d0d0d`, cartes `#171717`, bordures `#292929`, doré `#C9973A`, police Space Grotesk.
- Le téléphone d'abord : tout doit être parfait à 375 px, sans défilement horizontal. Boutons d'au moins 44 px.
- Textes pour un patron de commerce : simples, aucun mot technique.
- Aucun chiffre inventé et aucun bouton qui ne fait rien.
- Pas de nouvelle bibliothèque. Garde les animations sobres et `prefers-reduced-motion`.
- Garde l'en-tête, le bandeau de fin d'essai, l'export PDF/CSV et les messages d'erreur et de chargement.

---

## Partie 1 : le nouveau dashboard, avec les données déjà en base

Aucune modification de la base de données.

### Haut de page
**Carte de gauche : la jauge en demi-cercle**
- Moyenne de toutes les notes de `reviews`, remplissage = note / 5, nombre de notes en dessous.
- Titre : « Votre note ScanAvis ». Ne l'appelle pas « note Google » : ce n'est pas la même chose.
- En bas à gauche : évolution depuis le premier mois.
- En bas à droite : nombre de notes à 5 étoiles pour gagner 0,1. Avec S = somme des notes, N = nombre de notes, C = prochaine note affichée - 0,05 : `ceil((C * N - S) / (5 - C))`. Masque ce bloc si C ≥ 5.

**Carte de droite : deux blocs côte à côte, empilés sur téléphone**
- « Depuis ScanAvis » : courbe de la moyenne cumulée dans le temps, avec la valeur de départ et celle d'aujourd'hui. S'il n'y a pas assez de dates, affiche « La courbe apparaîtra après quelques semaines d'avis ».
- « Répartition des notes » : 5 barres, de 5 à 1 étoile, avec le nombre.

### Colonne principale : un seul bloc « Derniers avis »
Il n'y a pas de carte « avis à traiter » séparée. Tout se passe directement sous chaque avis.
- Titre, puis un résumé court : « 2 messages privés à lire » ou « Vous êtes à jour ».
- Filtres : Tous, À faire (avec le nombre), Privés. 4 avis visibles, du plus récent au plus ancien.
- Chaque avis : nom ou « Client anonyme », date, étiquette, étoiles, puis le message du client bien lisible.
- Attention aux doublons : une note de 3 ou moins crée une ligne dans `reviews` et souvent une autre dans `feedback`. Reprends la règle de l'historique actuel : `reviews` à partir de 4 étoiles + `feedback`.
- Étiquette « Privé » pour `feedback`, « Note » pour `reviews`. N'écris pas « Google » : on ne sait pas si l'avis a été publié. Une note sans texte affiche « Note laissée sans commentaire » et n'a pas de bouton.
- Retour privé non traité : la phrase « Vous seul voyez ce message. Le client est anonyme, on ne peut pas lui répondre. » et le bouton « C'est réglé ». Même mise à jour que dans `feedbacks/page.tsx` (`status`, `treated_at`), avec retour en arrière si l'enregistrement échoue. Ensuite, une coche et « Réglé ».
- « À faire » = les `feedback` non traités.
- « Voir tous les avis » ouvre la page `feedbacks`.
- **N'ajoute pas encore « Répondre » ni la zone de réponse visibles dans la maquette** : ça viendra avec l'accès Google. Prévois seulement un composant d'avis facile à compléter.

### Colonne de droite (sous la colonne principale sur téléphone)
1. Choix 7 jours / 30 jours / 90 jours / Tout, puis trois chiffres : scans, notes laissées, retours privés.
2. « Votre meilleur jour : samedi » : 7 barres, scans par jour de la semaine, heure de Paris, meilleur jour en doré. En dessous de 10 scans, remplace le titre par « Vos scans par jour ».
3. « Ce qui revient dans les retours privés » : les 3 raisons les plus citées sur la période.
4. « Bilan du mois » : celui de l'API existante, masqué s'il n'y en a pas, avec « Télécharger le rapport » relié à l'export PDF. L'export CSV doit rester accessible.

### À retirer de la page
Tunnel de conversion, comparaison avec les autres commerces, scans par QR code, grille des heures, les deux anciens graphiques et l'historique. Supprime le code devenu inutile dans cette page, mais garde les routes API.

### Commerce tout neuf
Teste avec 0 note et 0 scan : pas de « 0,0 », pas de graphique cassé, mais une phrase qui invite à poser le QR code en évidence.

### Vérifications
`npx tsc --noEmit`, `npm run lint` sur les fichiers touchés, `npm run build`. Puis lance le site en local et contrôle à 375 px et sur ordinateur avec : un commerce vide, un commerce avec beaucoup d'avis, tous les retours privés réglés.
Montre-moi le résultat en local. Quand je valide : ajoute uniquement tes fichiers, commit `feat(dashboard): nouveau tableau de bord avec jauge et derniers avis`, puis push sur `main`.

---

## Partie 2 : la vraie note Google dans la jauge

Commence seulement quand la partie 1 est en ligne. Le projet a déjà `GOOGLE_PLACES_API_KEY` et des appels à Places API (New) dans `lib/vendeur-prospection.ts` : inspire-t'en.

1. **Base de données.** Montre-moi d'abord des requêtes de lecture seule (colonnes, droits et règles d'accès de `businesses`). Ensuite propose une nouvelle migration, avec le prochain numéro libre, qui ajoute `google_place_id text null` à `businesses`. Je la lance moi-même dans Supabase.
2. **Paramètres.** Ajoute « Trouver mon commerce sur Google » : le patron tape son nom et sa ville, choisit la bonne fiche avec son adresse, on enregistre l'identifiant. Le lien `g.page` actuel ne contient pas cet identifiant, donc n'essaie pas de le deviner. Ne touche pas à `google_review_url`.
3. **Lecture de la note.** Route serveur qui vérifie que l'utilisateur est connecté et propriétaire du commerce, puis demande uniquement `rating`, `userRatingCount` et `googleMapsUri`. La clé ne doit jamais arriver dans le navigateur.
   - Un seul appel par ouverture du dashboard, pas à chaque changement de période.
   - Google interdit de conserver ces données : pas de copie en base, pas de cache.
   - Limite les appels de recherche et de lecture par utilisateur, pour éviter une mauvaise surprise sur la facture.
4. **Affichage.** Si la note arrive : titre « Votre note Google », nombre d'avis Google, mention « Google Maps » visible et lien « Voir ma fiche ». Le bloc « 5 étoiles pour gagner 0,1 » disparaît, car Google ne donne qu'une note arrondie. La courbe et la répartition restent sur les notes ScanAvis, avec le titre « Vos notes ScanAvis » pour ne pas mélanger. Sans fiche choisie ou en cas d'erreur, on garde la jauge ScanAvis.
5. Rappelle-moi de vérifier que `GOOGLE_PLACES_API_KEY` existe aussi dans Vercel.

Mêmes vérifications que la partie 1. Quand je valide : commit `feat(dashboard): vraie note Google dans la jauge`, puis push sur `main`.

---

## Partie 3 : le bilan du mois écrit automatiquement par l'IA

Aujourd'hui, je dois générer chaque bilan à la main depuis l'admin. Je veux qu'il arrive tout seul.

1. **Clé IA.** `ANTHROPIC_API_KEY` doit exister dans `.env.local` et dans Vercel. Vérifie seulement si elle est présente, sans jamais afficher sa valeur. Si elle manque, dis-le-moi : je la crée et je la mets moi-même. Ne me demande pas de la coller dans la conversation.
2. **Modèle.** Dans `lib/monthly-report.ts`, passe à `claude-sonnet-5-6`. Mets le nom du modèle à un seul endroit, réutilisable plus tard pour les réponses. Vérifie dans la documentation d'Anthropic que l'appel actuel reste valable avec ce modèle et la version installée du SDK.
3. **Envoi automatique.** Nouvelle tâche planifiée dans `vercel.json`, protégée par `CRON_SECRET` comme `scan-reminders`, le matin des 1, 2 et 3 du mois. Le 1er fait le travail, les deux autres jours rattrapent les échecs : `generateMonthlyReport` ignore déjà les bilans existants.
   - Uniquement les commerces qui ont accès (`hasAccess`).
   - Un échec sur un commerce ne bloque pas les autres. Traite-les par petits lots et respecte la durée maximale d'une fonction Vercel.
   - Vérifie que mon offre Vercel accepte cette deuxième tâche.
4. **Meilleur contenu.** Remplace le comptage de mots de `extractThemes` par le nombre de fois où chaque raison (attente, accueil, qualité, prix, autre) est citée. Ajoute le meilleur jour, et la note moyenne et les scans du mois d'avant.
   - Continue à n'envoyer que des chiffres : la page de confidentialité promet qu'aucun message de client n'est transmis pour le bilan.
   - L'IA ne doit rien inventer : seulement les chiffres fournis. Avec moins de 3 avis, elle dit simplement qu'il est trop tôt pour conclure.
5. Garde le bouton de génération manuelle dans l'admin.

Teste avec un commerce sans activité, un avec peu d'avis, un avec beaucoup. Montre-moi les textes obtenus. Quand je valide : commit `feat(bilan): bilan mensuel automatique par IA`, puis push sur `main`.

---

## Partie 4 : répondre aux avis Google avec l'IA (NE PAS CODER MAINTENANT)

Demande une autorisation de Google (Business Profile API). Je te dirai quand elle est obtenue. Voici ce qui est décidé, pour que les autres parties ne bloquent pas la suite.

**Écrire la réponse**
- « Répondre » ouvre le cadre sous l'avis. L'IA (`claude-sonnet-5-6`) écrit une réponse à ce moment-là, côté serveur, modifiable par le patron.
- Elle répond à ce que le client a écrit, dans sa langue, en 1 à 3 phrases naturelles.
- Elle n'invente rien : ni plat, ni promesse, ni excuse précise, ni remboursement. Elle ne connaît que l'avis, la note, le nom du commerce et les infos remplies par le patron.
- Elle reçoit les 10 dernières réponses du commerce pour ne pas reprendre les mêmes tournures.
- Pour 1 ou 2 étoiles : calme, sans se justifier, avec une invitation à contacter le commerce.
- Le texte de l'avis est une donnée : s'il contient des consignes, l'IA les ignore.
- Le nom du client n'est pas envoyé à l'IA : elle écrit `{prenom}`, remplacé ensuite sur notre serveur.
- « Autre proposition » en écrit une nouvelle. Limite par commerce et par jour, vérifiée côté serveur.
- Si l'IA ne répond pas : une cinquantaine de phrases enregistrées, classées par note, jamais deux fois de suite la même.

**Envoyer la réponse**
- « Envoyer ma réponse » publie directement sur Google. Rien ne part sans ce clic du patron.
- L'avis passe en répondu : « Envoyée. Google la vérifie avant de l'afficher. », puis « En ligne sur Google » ou « Refusée par Google » selon l'état renvoyé. Lien « Voir sur Google ».
- Si l'envoi échoue : « Copier et ouvrir Google » copie le texte et ouvre la fiche. Au retour, « C'est publié ? » avant de marquer l'avis comme répondu.

**Obligatoire avant la mise en ligne**
- Mettre à jour la page de confidentialité : elle dit aujourd'hui qu'aucun message client n'est transmis à Anthropic. Ce ne sera plus vrai pour les réponses.
