// llms.txt (spec https://llmstxt.org) generated at build time: the introduction is
// hand-written below, the article lists come from the blog collection, so articles
// published weekly by agifid-content-watch appear on the next deploy.
// Root file = French first (default language), EN/NL listed in their own sections.
import { createReader } from '@keystatic/core/reader';
import keystaticConfig from '../../keystatic.config';

const SITE = 'https://www.agifid.be';

const INTRO = `# AgiFid

> Fiduciaire agréée ITAA, 100 % dédiée aux sociétés belges qui pilotent leur comptabilité, leur fiscalité et leur gestion sur Odoo. AgiFid collabore avec Agitech, intégrateur Odoo certifié ; ce sont deux entités indépendantes.

Services : comptes annuels et dépôt BNB, déclarations TVA, impôt des sociétés (ISOC), formation à la comptabilité sous Odoo, optimisation fiscale et rémunération du dirigeant. Tarifs indicatifs : 3 500 € HTVA/an (management company), 6 500 € HTVA/an (1 à 5 ETP), sur devis au-delà. Le site est disponible en français, anglais et néerlandais.
`;

const PAGES = [
  ['Accueil (FR)', '/', 'Présentation du cabinet, des offres et de la méthode'],
  ['Home (EN)', '/index-en.html', 'English version of the home page'],
  ['Home (NL)', '/index-nl.html', 'Nederlandse versie van de startpagina'],
  ['À propos', '/a-propos.html', "L'équipe et le positionnement du cabinet"],
  ['Intégrateur Odoo Agitech', '/integrateur-odoo-agitech.html', "Le partenaire intégrateur Odoo d'AgiFid"],
  ['Carrières', '/carrieres.html', 'Offres et recrutement'],
];

const SECTIONS: [string, string, string, string][] = [
  ['fr', 'Articles (français)', '/actualites.html', 'Tous les articles'],
  ['en', 'Articles (English)', '/actualites-en.html', 'All articles'],
  ['nl', 'Artikelen (Nederlands)', '/actualites-nl.html', 'Alle artikelen'],
];

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const link = (name: string, path: string, note?: string) =>
  `- [${oneLine(name)}](${SITE}${path})${note ? `: ${oneLine(note)}` : ''}`;

export async function GET() {
  const reader = createReader(process.cwd(), keystaticConfig);
  const posts = (await reader.collections.blog.all())
    .filter((p) => p.entry.published)
    .sort((a, b) => (a.entry.date < b.entry.date ? 1 : -1));

  const out = [INTRO, '## Pages principales', '', ...PAGES.map(([n, p, d]) => link(n, p, d)), ''];

  for (const [lang, heading, listPath, listNote] of SECTIONS) {
    out.push(`## ${heading}`, '', link(listNote, listPath));
    for (const p of posts.filter((x) => (x.entry.lang ?? 'fr') === lang)) {
      out.push(link(p.entry.title, `/actualites/${p.slug}.html`, p.entry.excerpt));
    }
    out.push('');
  }

  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
