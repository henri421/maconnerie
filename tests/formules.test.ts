/**
 * Classeur Excel a formules (fiche 11.3, T5 et T6) : le classeur dit la meme
 * chose que le noyau sur chaque branche (6.1, 6.1.3, 6.2, 6.3, rangs de rho_n,
 * fluage, joints, appuis), dans les deux langues, et respecte le gabarit commun.
 */

import { describe, expect, it } from 'vitest';
import { classeurDeCalcul, definirLangue, ecartsDeConcordance, verifierGabaritXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurMaconnerie } from '../src/formules';
import { calculer, type Donnees, type Materiau } from '../src/maconnerie';
import { T } from '../app/src/form';
import { titreVerification } from '../app/src/vue';
import { classeurDuCalcul } from '../app/src/excel';

const CARTOUCHE: CartoucheXlsx = {
  titre: 'Mur en maçonnerie', projet: 'Essai', element: 'Mur M1', outil: 'maconnerie', version: '0.1.0 (test)', norme: 'EN 1996-1-1', date: '2026-11-29',
};

const materiau = (m: Partial<Materiau> = {}): Materiau => ({
  groupe: 1, mortier: 'courant', fb: 15, fm: 10, K: 0.55, alpha: 0.7, beta: 0.3, fvk0: 0.2, fxk1: 0.1, fxk2: 0.4,
  gammaM: 2.2, phi: 1.5, KE: 1000, lambdaC: 15, jointsRemplis: true, jointLongitudinal: false, ...m,
});
const cas = (d: Partial<Donnees> = {}): Donnees => ({
  t: 0.2, h: 2.8, L: 4, poids: 20, appuis: 'dalle', bordsVerticaux: 0, materiau: materiau(), NG: 80, NQ: 30, eTete: 0.01, ePied: 0,
  concentree: { N: 90, a: 0.2, b: 0.2, a1: 0.5, hc: 2.8, e: 0 },
  contreventement: { V: 40, bras: 2.8 },
  laterale: { wk: 0.6, appuis: 2, alpha2: null, cumulVertical: false, psi0: 0.6 },
  ...d,
});
const nu = { concentree: null, contreventement: null, laterale: null };

const CAS: Array<[string, Donnees]> = [
  ['tous les groupes, rang 2, dalle', cas()],
  ['non conforme : charge forte et mur elance', cas({ NG: 600, NQ: 300, h: 4.5, t: 0.15 })],
  ['plancher bois, rang 2', cas({ appuis: 'bois', eTete: 0.05, ePied: 0.03 })],
  ['dalle avec retombee (e_t > t/4), rho_2 = 1', cas({ eTete: 0.06 })],
  ['rang 3, h <= 3,5 L', cas({ bordsVerticaux: 1, L: 2, t: 0.2 })],
  ['rang 3, h > 3,5 L', cas({ bordsVerticaux: 1, L: 0.7, t: 0.2, h: 3 })],
  ['rang 4, h <= 1,15 L', cas({ bordsVerticaux: 2, L: 3, t: 0.2 })],
  ['rang 4, h > 1,15 L', cas({ bordsVerticaux: 2, L: 1.5, t: 0.2, h: 2.8 })],
  ['section reduite (A < 0,1 m2)', cas({ L: 0.4, t: 0.2, ...nu })],
  ['fluage (lambda > lambda_c) et excentricites opposees', cas({ h: 3.6, t: 0.15, eTete: 0.02, ePied: -0.02, ...nu })],
  ['joint longitudinal, mortier courant', cas({ materiau: materiau({ jointLongitudinal: true }) })],
  ['groupe 2 : beta = 1, joints non remplis', cas({ materiau: materiau({ groupe: 2, K: 0.45, jointsRemplis: false }) })],
  ['charge concentree seule, rapport A_b/A_ef > 0,45', cas({ concentree: { N: 90, a: 0.6, b: 0.2, a1: 0.1, hc: 0.5, e: 0 }, contreventement: null, laterale: null })],
  ['cisaillement : e <= L/6 puis sigma_max', cas({ concentree: null, laterale: null, contreventement: { V: 15, bras: 1 } })],
  ['cisaillement : L/6 < e < L/2, plafond de f_vk', cas({ concentree: null, laterale: null, contreventement: { V: 60, bras: 4 }, materiau: materiau({ fvk0: 0.4, fb: 5 }) })],
  ['cisaillement : sigma_max infini, verification omise', cas({ concentree: null, laterale: null, contreventement: { V: 400, bras: 8 } })],
  ['laterale, 2 appuis, cumul avec le vent', cas({ concentree: null, contreventement: null, laterale: { wk: 0.8, appuis: 2, alpha2: null, cumulVertical: true, psi0: 0.6 } })],
  ['laterale, 3 appuis avec alpha_2', cas({ concentree: null, contreventement: null, laterale: { wk: 0.8, appuis: 3, alpha2: 0.04, cumulVertical: false, psi0: 0.6 } })],
  ['laterale, 4 appuis, contrainte favorable plafonnee', cas({ NG: 700, concentree: null, contreventement: null, laterale: { wk: 0.8, appuis: 4, alpha2: 0.03, cumulVertical: true, psi0: 0.6 } })],
  ['laterale, 3 appuis sans alpha_2 : verification omise', cas({ concentree: null, contreventement: null, laterale: { wk: 0.8, appuis: 3, alpha2: null, cumulVertical: false, psi0: 0.6 } })],
  ['charges seules', cas(nu)],
];

const classeur = (d: Donnees, lang: 'fr' | 'en' = 'fr'): ClasseurCalcul => {
  definirLangue(lang);
  try {
    return classeurMaconnerie(d, calculer(d), CARTOUCHE, { T, titreVerification });
  } finally {
    definirLangue('fr');
  }
};

describe('concordance du classeur avec le noyau', () => {
  for (const [nom, d] of CAS) {
    it(nom, () => {
      const c = classeur(d);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
    });
    it(`${nom} (anglais)`, () => {
      const c = classeur(d, 'en');
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
    });
  }
});

describe('contenu', () => {
  it('les valeurs et verifications sont celles du noyau, le non conforme est detecte', () => {
    const d = cas({ NG: 600, NQ: 300, h: 4.5, t: 0.15 });
    const r = calculer(d);
    const c = classeur(d);
    const pire = r.niveaux.reduce((x, y) => (y.taux > x.taux ? y : x));
    const vv = c.verifications.find((x) => x.nom === titreVerification('vertical'));
    expect(vv?.valeurSollicitation).toBeCloseTo(pire.N, 9);
    expect(vv?.valeurResistance).toBeCloseTo(pire.NRd, 9);
    expect(r.verifications.some((x) => x.taux !== null && x.taux > 1)).toBe(true);
  });
  it('un calcul de rang 3, 4 et 2 ne partage pas la meme formule de rho_n', () => {
    const formule = (d: Donnees): string => classeur(d).calcul.flatMap((g) => g.lignes).find((l) => l.nom === 'rho_n')!.formule as string;
    expect(new Set([formule(cas()), formule(cas({ bordsVerticaux: 1, L: 2 })), formule(cas({ bordsVerticaux: 2, L: 3 }))]).size).toBe(3);
  });
  it('toutes les lignes de calcul sont des formules', () => {
    for (const [, d] of CAS) for (const g of classeur(d).calcul) for (const l of g.lignes) expect(typeof l.formule).toBe('string');
  });
  it('les verifications omises ne sont pas dans le classeur', () => {
    const noms = (d: Donnees): string[] => classeur(d).verifications.map((x) => x.nom);
    expect(noms(cas({ ...nu, laterale: { wk: 0.8, appuis: 3, alpha2: null, cumulVertical: false, psi0: 0.6 } }))).not.toContain(titreVerification('laterale'));
    expect(noms(cas({ concentree: null, laterale: null, contreventement: { V: 400, bras: 8 } }))).not.toContain(titreVerification('compression-lc'));
  });
  it('les coefficients partiels viennent du noyau (moteur d actions commun)', () => {
    const c = classeur(cas());
    const l = c.donnees.flatMap((g) => g.lignes);
    expect(l.find((x) => x.nom === 'gamma_G')?.valeur).toBe(1.35);
    expect(l.find((x) => x.nom === 'gamma_Q')?.valeur).toBe(1.5);
  });
});

describe('anglais', () => {
  for (const [nom, d] of CAS) {
    it(`aucun libelle francais : ${nom}`, () => {
      const fr = classeur(d);
      const en = classeur(d, 'en');
      expect(en.donnees.map((g) => g.titre)).not.toEqual(fr.donnees.map((g) => g.titre));
      for (const [i, g] of en.donnees.entries()) {
        expect(g.titre).not.toBe(fr.donnees[i].titre);
        for (const [j, l] of g.lignes.entries()) {
          const f = fr.donnees[i].lignes[j];
          if (l.grandeur === f.grandeur) expect(l.nom ?? l.grandeur).toBeTruthy();
          expect(String(l.source ?? '')).not.toMatch(/tableau|annexe/);
        }
      }
      for (const [i, g] of en.calcul.entries()) {
        expect(g.titre).not.toBe(fr.calcul[i].titre);
        for (const l of g.lignes) expect(l.clause ?? '').not.toMatch(/tableau|annexe/);
      }
      for (const [i, v] of en.verifications.entries()) {
        expect(v.nom).not.toBe(fr.verifications[i].nom);
        expect(v.clause ?? '').not.toMatch(/annexe/);
      }
    });
  }
  it('le classeur de l app suit la langue de la page', () => {
    const d = cas();
    definirLangue('en');
    const en = classeurDuCalcul(d, calculer(d), { titre: 'Wall', projet: 'P', element: '', date: '2026-11-29' });
    definirLangue('fr');
    const fr = classeurDuCalcul(d, calculer(d), { titre: 'Mur', projet: 'P', element: '', date: '2026-11-29' });
    expect(en.cartouche.element).toBe('Wall');
    expect(fr.cartouche.element).toBe('Mur');
    expect(ecartsDeConcordance(en)).toEqual([]);
  });
});
