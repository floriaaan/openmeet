# OpenMeet

Alternative libre à Meetup : groupes, événements, discussion, blog et espace admin, en anglais et en français.

- Les objectifs mesurables et ce qui ne doit pas bouger sont dans [STANDARDS.md](STANDARDS.md). Les respecter à chaque modification.
- Gestionnaire de paquets : Yarn 1 (`yarn install --frozen-lockfile`).
- Tests dans un navigateur : `npx playwright test`. `BASE_URL` choisit le site testé.
- Tests des droits : `yarn test`, avec la base jetable du projet Docker `openmeet-test` (voir README). Ne jamais viser une autre base.
- Schéma et droits : `supabase/migrations`. Un fichier déjà publié ne se modifie pas, on en ajoute un.
- Un test ne se désactive pas et ne s'allège pas pour faire passer une modification.
