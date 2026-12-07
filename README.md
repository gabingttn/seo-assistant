# SEO Assistant

Un assistant IA qui permet d'interroger ses données Search Console et GA4 en langage naturel.

## Le problème
Les consultants SEO passent beaucoup de temps à naviguer entre
Search Console, GA4 et des exports Excel pour répondre à des
questions simples : quelles pages perdent du trafic ? Quelles
requêtes progressent ?

## La solution
L'utilisateur connecte son compte Google, l'outil importe
chaque jour ses données dans une base Postgres, et un assistant
IA répond à ses questions à partir de ces données.

## Fonctionnalités prévues (V1)
- Connexion sécurisée avec un compte Google (OAuth)
- Import quotidien des données Search Console et GA4
- Assistant IA qui répond en langage naturel, chiffres à l'appui
- Interface web simple

## Stack
- TypeScript (Node.js)
- PostgreSQL
- API Search Console et Google Analytics Data
- API LLM (tool calling)
- Docker, Google Cloud Run, GitHub Actions

## Statut
🚧 En cours de développement
