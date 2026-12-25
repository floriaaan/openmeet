# Standards d'OpenMeet

Validés par le propriétaire du projet le 25 décembre 2026. Une cible ne peut pas devenir moins bonne que la valeur de départ.

## Qualité

| | Standard | Vérification | Départ | Cible |
|---|---|---|---|---|
| Q1 | Parcours essentiels testés | Tests Playwright (`tests/e2e`) | 0 | 10 parcours, tous réussis |
| Q2 | Code typé | TypeScript strict | 0 % | 100 %, 0 erreur |
| Q3 | Build et contrôle automatique | GitHub Actions, image Docker | échec sur Node 22 | réussite à chaque envoi |
| Q4 | Accessibilité | axe, règles WCAG A et AA, 9 pages | 87 éléments graves ou critiques | 0 |
| Q5 | Peu de code en double | jscpd, 5 lignes et 50 unités minimum | 9,1 % | 3 % au plus |
| Q6 | Couverture par les tests | Vitest et Playwright | 0 % | 80 % au moins |

## Sécurité

| | Standard | Vérification | Départ | Cible |
|---|---|---|---|---|
| S1 | Droits vérifiés par la base | Tests table par table, refus compris | aucun test | 0 accès indu |
| S2 | Dépendances saines | Audit des dépendances de production | 10 critiques, 90 élevées | 0 critique, 0 élevée |
| S3 | E-mail et téléphone privés | Tests sur les réponses du serveur | non garanti | jamais envoyés à un autre utilisateur |
| S4 | Entrées contrôlées | Tests de refus | contrôles dans le navigateur seulement | toutes les écritures |
| S5 | Secrets hors du code | Recherche automatique | 0 trouvé | 0 |

## Performance

Mobile simulé (Pixel 5, 1,6 Mbit/s, latence de 150 ms, processeur ralenti 4 fois), valeur du milieu de 7 essais, 100 groupes et 200 événements fictifs. La valeur de départ a été prise sans données et sans images externes.

| | Standard | Départ | Cible |
|---|---|---|---|
| P1 | Affichage du plus grand élément (LCP) | accueil 868 ms, `/group/all` 768 ms | pas plus |
| P2 | JavaScript envoyé au chargement | 327 ko et 325 ko | 200 ko au plus |
| P3 | Poids total de l'accueil | 1 010 ko | 500 ko au plus |
| P4 | Requêtes à la base par page | une ou plusieurs par carte | nombre fixe, quel que soit le volume |
| P5 | Durée du build (4 cœurs, hors installation) | 45,9 s | 45 s au plus |

## Ce qui ne bouge pas

- Les adresses des pages, sans préfixe en anglais et sous `/fr` en français.
- Le logo, le nom et les couleurs : vert pour les groupes, violet pour les événements, jaune pour la discussion.

`tests/e2e/intouchable.spec.ts` le vérifie.
