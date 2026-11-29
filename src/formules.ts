/**
 * Description du calcul pour le classeur Excel commun (fiche 11.3, T5) : les
 * saisies, les formules en syntaxe Excel avec noms definis, et les valeurs du
 * noyau a mettre en cache. La mise en page est celle d'aedificium-ui
 * (`classeurDeCalcul`) ; ce module ne fournit que des donnees.
 *
 * Le classeur represente le cas calcule : les branches structurelles (rang du
 * coefficient rho_n, joints remplis, appuis du panneau, groupe de l'element)
 * sont figees ; les nombres restent modifiables dans Excel. Une verification
 * impossible (resistance nulle, sigma_max infini, alpha_2 manquant) est omise.
 *
 * Seules importations d'execution : les constantes du noyau (coefficients
 * partiels de l'EN 1990 venus du moteur d'actions commun, elancement limite).
 * Les libelles passent par `Traduction` (mecanisme T de l'app). Unites : m, kN,
 * kN/m, N/mm2 ; excentricites en mm.
 */

import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import { ELANCEMENT_MAX, GAMMA_G, GAMMA_Q, type CleVerification, type Donnees, type Resultat } from './maconnerie';

export interface Traduction {
  /** Choisit le libelle francais ou anglais selon la langue courante. */
  T: (fr: string, en: string) => string;
  /** Titre d'une verification, dans la langue courante. */
  titreVerification: (cle: CleVerification) => string;
}

/** Clause affichee de chaque verification. */
const CLAUSES: Record<CleVerification, string> = {
  vertical: '6.1.2 · annexe G',
  elancement: '5.5.1.4',
  concentree: '6.1.3',
  'concentree-milieu': '6.1.3(5)',
  cisaillement: '6.2 · 3.6.2',
  'compression-lc': '6.2(5)',
  laterale: '6.3.1 · 5.5.5',
};

/** Plus petit nombre de decimales (0 a 3) qui ecrit la valeur sans la deformer. */
function decimalesDe(v: number): number {
  for (let d = 0; d < 3; d++) if (Math.abs(Number(v.toFixed(d)) - v) < 1e-9) return d;
  return 3;
}

/** Clause ou source : « tableau » et « annexe » suivent la langue (les numeros ne changent pas). */
const enAnglais = (c: string): string => c.replace(/tableau/g, 'table').replace(/annexe/g, 'annex');

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, source?: string, decimales?: number): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales: decimales ?? decimalesDe(valeur), source,
});
const texte = (grandeur: string, valeur: string, source?: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '', source });
const ligne = (grandeur: string, symbole: string, nom: string, formule: string, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, clause, decimales,
});

/**
 * Le classeur du calcul : donnees, calcul et verifications, dans l'ordre de
 * la note de calcul.
 */
export function classeurMaconnerie(d: Donnees, r: Resultat, cartouche: CartoucheXlsx, tr: Traduction): ClasseurCalcul {
  const T = tr.T;
  const C = (c: string | undefined): string | undefined => (c === undefined ? c : T(c, enAnglais(c)));
  const m = d.materiau;
  const courant = m.mortier === 'courant';
  const lat = d.laterale;
  const [nTete, nMilieu, nPied] = r.niveaux;
  const pp = d.poids * d.t * d.h;
  const cumul = lat !== null && lat.cumulVertical;
  const kReduit = m.jointLongitudinal && courant;
  const nomK = kReduit ? 'K_r' : 'K';

  // --- Donnees ---------------------------------------------------------------

  const geometrie: LigneDonneeXlsx[] = [
    donnee(T('Épaisseur', 'Thickness'), 't', 't', d.t, 'm'),
    donnee(T('Hauteur libre', 'Clear height'), 'h', 'h', d.h, 'm'),
    donnee(T('Longueur', 'Length'), 'L', 'L', d.L, 'm'),
    texte(T('Tête et pied', 'Top and bottom'), d.appuis === 'dalle' ? T('Dalle béton armé', 'RC slab') : T('Plancher bois', 'Timber floor')),
    texte(T('Bords verticaux raidis', 'Stiffened vertical edges'), String(d.bordsVerticaux)),
  ];
  const materiaux: LigneDonneeXlsx[] = [
    donnee(T('Résistance normalisée', 'Normalised strength'), 'f_b', 'f_b', m.fb, 'N/mm²'),
    donnee(T('Résistance du mortier', 'Mortar strength'), 'f_m', 'f_m', m.fm, 'N/mm²'),
    texte(T('Groupe', 'Group'), String(m.groupe)),
    donnee(T('Constante', 'Constant'), 'K', 'K', m.K, '-', 'tableau 3.3', 2),
    donnee(T('Exposant', 'Exponent'), 'α', 'alpha', m.alpha, '-', 'tableau 3.3', 2),
    donnee(T('Exposant', 'Exponent'), 'β', 'beta', m.beta, '-', 'tableau 3.3', 2),
    donnee(T('Cisaillement initial', 'Initial shear strength'), 'f_vk0', 'f_vk0', m.fvk0, 'N/mm²', 'tableau 3.4', 2),
    donnee(T('Flexion, plan parallèle aux lits', 'Flexure, plane parallel to bed joints'), 'f_xk1', 'f_xk1', m.fxk1, 'N/mm²', '3.6.4', 2),
    donnee(T('Flexion, plan perpendiculaire aux lits', 'Flexure, plane perpendicular to bed joints'), 'f_xk2', 'f_xk2', m.fxk2, 'N/mm²', '3.6.4', 2),
    donnee(T('Coefficient partiel', 'Partial factor'), 'γ_M', 'gamma_M', m.gammaM, '-', '2.4.3', 2),
    donnee(T('Fluage ultime', 'Final creep'), 'φ∞', 'phi_inf', m.phi, '-', undefined, 2),
    donnee(T('Rapport', 'Ratio'), 'E/f_k', 'KE', m.KE, '-', undefined, 0),
    donnee(T('Élancement limite pour le fluage', 'Slenderness limit for creep'), 'λ_c', 'lambda_c', m.lambdaC, '-', undefined, 0),
  ];
  const hypotheses: LigneDonneeXlsx[] = [
    texte(T('Joints verticaux remplis', 'Filled perpends'), m.jointsRemplis ? T('oui', 'yes') : T('non', 'no')),
    texte(T('Joint longitudinal', 'Longitudinal joint'), m.jointLongitudinal ? T('oui', 'yes') : T('non', 'no')),
    donnee(T('Élancement maximal', 'Maximum slenderness'), 'λ_max', 'lambda_max', ELANCEMENT_MAX, '-', '5.5.1.4', 0),
  ];
  const combinaisons: LigneDonneeXlsx[] = [
    donnee(T('Coefficient des actions permanentes', 'Factor on permanent actions'), 'γ_G', 'gamma_G', GAMMA_G, '-', 'EN 1990', 2),
    donnee(T('Coefficient des actions variables', 'Factor on variable actions'), 'γ_Q', 'gamma_Q', GAMMA_Q, '-', 'EN 1990', 2),
  ];
  const charges: LigneDonneeXlsx[] = [
    donnee(T('Permanente en tête', 'Permanent at top'), 'N_G', 'N_G', d.NG, 'kN/m'),
    donnee(T('Variable en tête', 'Variable at top'), 'N_Q', 'N_Q', d.NQ, 'kN/m'),
    donnee(T('Excentricité en tête', 'Top eccentricity'), 'e_t', 'e_t', d.eTete * 1000, 'mm'),
    donnee(T('Excentricité en pied', 'Bottom eccentricity'), 'e_b', 'e_b', d.ePied * 1000, 'mm'),
    donnee(T('Poids volumique', 'Unit weight'), 'γ', 'gamma_w', d.poids, 'kN/m³'),
  ];

  const groupesDonnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    { titre: T('Géométrie', 'Geometry'), lignes: geometrie },
    { titre: T('Matériaux', 'Materials'), lignes: materiaux },
    { titre: T('Hypothèses', 'Assumptions'), lignes: hypotheses },
    { titre: T('Charges', 'Loads'), lignes: charges },
    { titre: T('Combinaisons', 'Combinations'), lignes: combinaisons },
  ];
  const c = d.concentree;
  if (c !== null) {
    groupesDonnees.push({
      titre: T('Charge concentrée', 'Concentrated load'),
      lignes: [
        donnee(T('Charge concentrée', 'Concentrated load'), 'N_Edc', 'N_Edc', c.N, 'kN'),
        donnee(T('Longueur d’appui', 'Bearing length'), 'a', 'a_c', c.a, 'm'),
        donnee(T('Largeur d’appui', 'Bearing width'), 'b', 'b_c', c.b, 'm'),
        donnee(T('Distance au bord', 'Distance to the end'), 'a₁', 'a_1', c.a1, 'm'),
        donnee(T('Hauteur libre sous l’appui', 'Clear height under the bearing'), 'h_c', 'h_c', c.hc, 'm'),
        ...(m.groupe === 1 ? [] : [donnee(T('Majoration', 'Enhancement'), 'β', 'beta_c', 1, '-', '6.1.3(3)', 2)]),
      ],
    });
  }
  const v = d.contreventement;
  if (v !== null) {
    groupesDonnees.push({
      titre: T('Contreventement', 'Bracing'),
      lignes: [
        donnee(T('Effort de contreventement', 'Bracing force'), 'V_Ed', 'V_Ed', v.V, 'kN'),
        donnee(T('Bras de levier', 'Lever arm'), 'z', 'bras_V', v.bras, 'm'),
      ],
    });
  }
  if (lat !== null) {
    groupesDonnees.push({
      titre: T('Charge latérale', 'Lateral load'),
      lignes: [
        donnee(T('Charge latérale', 'Lateral load'), 'w_k', 'w_k', lat.wk, 'kN/m²'),
        texte(T('Appuis du panneau', 'Panel supports'), String(lat.appuis)),
        texte(T('Cumul avec la charge verticale (6.4.2)', 'Combined with the vertical load (6.4.2)'), cumul ? T('oui', 'yes') : T('non', 'no')),
        ...(cumul ? [donnee(T('Coefficient de combinaison du vent', 'Combination factor of wind'), 'ψ₀', 'psi_0', lat.psi0, '-', undefined, 2)] : []),
        ...(lat.appuis !== 2 && lat.alpha2 !== null ? [donnee(T('Coefficient de moment', 'Moment coefficient'), 'α₂', 'alpha_2', lat.alpha2, '-', 'annexe E', 3)] : []),
      ],
    });
  }

  // --- Calcul ------------------------------------------------------------------

  // Grandeurs que le noyau ne rend pas : calcul local, memes expressions que les formules.
  const Mm = (nTete.N * d.eTete + nPied.N * d.ePied) / 2;
  const emin = 0.05 * d.t * 1000;
  const rapportE = r.emk / d.t;
  const retombe = d.appuis === 'dalle' && Math.abs(d.eTete) > 0.25 * d.t;
  const rho2 = d.appuis === 'bois' || retombe ? 1 : 0.75;

  const maconnerie: LigneCalculXlsx[] = [
    ...(kReduit ? [ligne(T('Constante réduite (joint longitudinal)', 'Reduced constant (longitudinal joint)'), 'K', 'K_r', 'K*0.8', m.K * 0.8, '-', undefined, 3)] : []),
    ligne(T('Section', 'Section'), 'A', 'A_mur', 't*L', r.A, 'm²', undefined, 3),
    ligne(T('Résistance caractéristique', 'Characteristic strength'), 'f_k', 'f_k', `${nomK}*POWER(f_b,alpha)*POWER(f_m,beta)`, r.fk, 'N/mm²', '(3.1)', 2),
    ligne(T('Résistance de calcul, section entière', 'Design strength, full section'), 'f_d', 'f_d_brut', 'f_k/gamma_M', r.fdBrut, 'N/mm²', '2.4.3', 2),
    ligne(T('Résistance de calcul', 'Design strength'), 'f_d', 'f_d', 'IF(A_mur<0.1,f_d_brut*(0.7+3*A_mur),f_d_brut)', r.fd, 'N/mm²', undefined, 2),
  ];

  const combi: LigneCalculXlsx[] = [
    ligne(T('Poids propre du mur', 'Self-weight of the wall'), 'P', 'p_p', 'gamma_w*t*h', pp, 'kN/m', undefined, 2),
    ligne(T('Charge verticale en tête', 'Vertical load at top'), 'N_t', 'N_t', 'gamma_G*N_G+gamma_Q*N_Q', nTete.N, 'kN/m', undefined, 1),
    ligne(T('Charge verticale à mi-hauteur', 'Vertical load at mid-height'), 'N_m', 'N_m', 'N_t+gamma_G*p_p/2', nMilieu.N, 'kN/m', undefined, 1),
    ligne(T('Charge verticale en pied', 'Vertical load at bottom'), 'N_b', 'N_b', 'N_t+gamma_G*p_p', nPied.N, 'kN/m', undefined, 1),
  ];

  const rangFormule =
    r.rang === 3
      ? 'IF(h<=3.5*L,rho_2/(1+POWER(rho_2*h/(3*L),2)),MAX(1.5*L/h,0.3))'
      : r.rang === 4
        ? 'IF(h<=1.15*L,rho_2/(1+POWER(rho_2*h/L,2)),0.5*L/h)'
        : 'rho_2';
  const eurm = cumul ? 'ABS(M_m)/N_m*1000+e_hm+e_init' : 'ABS(M_m)/N_m*1000+e_init';
  const elancement: LigneCalculXlsx[] = [
    ligne(T('Coefficient de réduction, bords libres', 'Reduction factor, free edges'), 'ρ₂', 'rho_2', d.appuis === 'dalle' ? 'IF(ABS(e_t)>250*t,1,0.75)' : '1', rho2, '-', '5.5.1.2', 2),
    ligne(T('Coefficient de réduction', 'Reduction factor'), `ρ_${r.rang}`, 'rho_n', rangFormule, r.rho, '-', '5.5.1.2', 3),
    ligne(T('Hauteur effective', 'Effective height'), 'h_ef', 'h_ef', 'rho_n*h', r.hef, 'm', '5.5.1.2', 2),
    ligne(T('Élancement', 'Slenderness'), 'λ', 'lambda', 'h_ef/t', r.lambda, '-', '5.5.1.4', 1),
    ligne(T('Excentricité initiale', 'Initial eccentricity'), 'e_init', 'e_init', 'h_ef/450*1000', r.einit * 1000, 'mm', undefined, 1),
    ...(cumul
      ? [ligne(T('Due à la charge latérale', 'Due to lateral load'), 'e_hm', 'e_hm', '1000*gamma_Q*psi_0*w_k*POWER(h,2)/8/N_m', r.ehm * 1000, 'mm', '6.4.2', 1)]
      : []),
    ligne(T('Moment à mi-hauteur', 'Mid-height moment'), 'M_m', 'M_m', '(N_t*e_t+N_b*e_b)/2000', Mm, 'kN·m/m', '(6.7)', 3),
    ligne(T('Due aux charges', 'Due to loads'), 'e_m', 'e_m', eurm, r.em * 1000, 'mm', '(6.7)', 1),
    ligne(T('Due au fluage', 'Due to creep'), 'e_k', 'e_k', 'IF(lambda>lambda_c,0.002*phi_inf*lambda*SQRT(t*e_m/1000)*1000,0)', r.ek * 1000, 'mm', '(6.8)', 1),
    ligne(T('Excentricité minimale', 'Minimum eccentricity'), 'e_min', 'e_min', '0.05*t*1000', emin, 'mm', '(6.6)', 1),
    ligne(T('Excentricité à mi-hauteur', 'Mid-height eccentricity'), 'e_mk', 'e_mk', 'MAX(e_m+e_k,e_min)', r.emk * 1000, 'mm', '(6.6)', 1),
  ];

  const niveaux: LigneCalculXlsx[] = [
    ligne(T('Excentricité en tête', 'Top eccentricity'), 'e_top', 'e_top', 'MAX(ABS(e_t)+e_init,e_min)', nTete.e * 1000, 'mm', undefined, 1),
    ligne(T('Excentricité en pied', 'Bottom eccentricity'), 'e_bot', 'e_bot', 'MAX(ABS(e_b)+e_init,e_min)', nPied.e * 1000, 'mm', undefined, 1),
    ligne(T('Rapport e_mk / t', 'Ratio e_mk / t'), 'e_mk/t', 'rapport_e', 'e_mk/(1000*t)', rapportE, '-', 'annexe G', 3),
    ligne(T('Coefficient de réduction, tête', 'Reduction factor, top'), 'Φ_t', 'phi_t', 'MAX(0,1-2*e_top/(1000*t))', nTete.phi, '-', undefined, 3),
    ligne(
      T('Coefficient de réduction, mi-hauteur', 'Reduction factor, mid-height'),
      'Φ_m',
      'phi_m',
      'IF(rapport_e>=0.5,0,(1-2*rapport_e)*EXP(-POWER((lambda/SQRT(KE)-0.063)/(0.73-1.17*rapport_e),2)/2))',
      nMilieu.phi,
      '-',
      'annexe G',
      3,
    ),
    ligne(T('Coefficient de réduction, pied', 'Reduction factor, bottom'), 'Φ_b', 'phi_b', 'MAX(0,1-2*e_bot/(1000*t))', nPied.phi, '-', undefined, 3),
    ligne(T('Résistance, tête', 'Resistance, top'), 'N_Rd', 'N_Rd_t', 'phi_t*t*f_d*1000', nTete.NRd, 'kN/m', '6.1.2', 1),
    ligne(T('Résistance, mi-hauteur', 'Resistance, mid-height'), 'N_Rd', 'N_Rd_m', 'phi_m*t*f_d*1000', nMilieu.NRd, 'kN/m', '6.1.2', 1),
    ligne(T('Résistance, pied', 'Resistance, bottom'), 'N_Rd', 'N_Rd_b', 'phi_b*t*f_d*1000', nPied.NRd, 'kN/m', '6.1.2', 1),
  ];

  const calcul: GroupeXlsx<LigneCalculXlsx>[] = [
    { titre: T('Maçonnerie', 'Masonry'), lignes: maconnerie },
    { titre: T('Combinaisons', 'Combinations'), lignes: combi },
    { titre: T('Élancement et excentricités', 'Slenderness and eccentricities'), lignes: elancement },
    { titre: T('Charge verticale aux trois niveaux', 'Vertical load at the three levels'), lignes: niveaux },
  ];

  // --- Verifications -----------------------------------------------------------

  const verifications: VerificationXlsx[] = [];
  const verif = (cle: CleVerification, sollicitation: string, resistance: string, unite: string, decimales: number): void => {
    const x = r.verifications.find((y) => y.cle === cle);
    if (x === undefined || x.taux === null) return;
    if (!(Number.isFinite(x.E) && Number.isFinite(x.R) && x.R > 0)) return;
    verifications.push({ nom: tr.titreVerification(cle), sollicitation, resistance, unite, valeurSollicitation: x.E, valeurResistance: x.R, decimales, clause: CLAUSES[cle] });
  };

  // Niveau gouvernant : le plus charge, comme dans le noyau.
  const pire = r.niveaux.reduce((a, b) => (b.taux > a.taux ? b : a));
  const suffixe = pire.nom === 'tete' ? 't' : pire.nom === 'milieu' ? 'm' : 'b';
  verif('vertical', `N_${suffixe}`, `N_Rd_${suffixe}`, 'kN/m', 1);
  verif('elancement', 'lambda', 'lambda_max', '-', 1);

  if (c !== null && r.concentree !== null) {
    const x = r.concentree;
    const groupe1 = m.groupe === 1;
    calcul.push({
      titre: T('Charge concentrée', 'Concentrated load'),
      lignes: [
        ligne(T('Surface d’appui', 'Bearing area'), 'A_b', 'A_b', 'a_c*b_c', x.Ab, 'm²', '6.1.3', 4),
        ligne(T('Diffusion à mi-hauteur', 'Spread at mid-height'), 'l_d', 'l_diff', 'h_c/2*TAN(PI()/6)', (c.hc / 2) * Math.tan(Math.PI / 6), 'm', '6.1.3', 3),
        ligne(
          T('Longueur diffusée à mi-hauteur', 'Spread length at mid-height'),
          'l_efm',
          'l_efm',
          'a_c+MIN(l_diff,a_1)+MIN(l_diff,MAX(0,L-a_1-a_c))',
          x.lefm,
          'm',
          '6.1.3',
          2,
        ),
        ligne(T('Surface efficace', 'Effective area'), 'A_ef', 'A_ef', 'l_efm*t', x.Aef, 'm²', '6.1.3', 3),
        ligne(T('Rapport', 'Ratio'), 'A_b/A_ef', 'rapport_c', 'A_b/A_ef', x.rapport, '-', '6.1.3', 3),
        ...(groupe1
          ? [ligne(T('Majoration', 'Enhancement'), 'β', 'beta_c', 'MAX(1,MIN((1+0.3*a_1/h_c)*(1.5-1.1*MIN(rapport_c,0.45)),1.25+a_1/(2*h_c),1.5))', x.beta, '-', '(6.11)', 3)]
          : []),
        ligne(T('Résistance sous l’appui', 'Resistance under the bearing'), 'N_Rdc', 'N_Rdc', 'beta_c*A_b*f_d*1000', x.NRdc, 'kN', '6.1.3', 1),
        ligne(T('Charge à mi-hauteur, charges superposées', 'Load at mid-height, loads combined'), 'N_Ed', 'N_mc', 'N_Edc/l_efm+N_m', (r.verifications.find((y) => y.cle === 'concentree-milieu') as { E: number }).E, 'kN/m', '6.1.3(5)', 1),
      ],
    });
    verif('concentree', 'N_Edc', 'N_Rdc', 'kN', 1);
    verif('concentree-milieu', 'N_mc', 'N_Rd_m', 'kN/m', 1);
  }

  if (v !== null && r.cisaillement !== null) {
    const x = r.cisaillement;
    const NMax = nPied.N * d.L;
    const eMax = (v.V * v.bras) / NMax;
    const finie = Number.isFinite(x.sigmaMax);
    const plafond = m.jointsRemplis ? '0.065*f_b' : '0.045*f_b';
    const brut = m.jointsRemplis ? 'f_vk0+0.4*sigma_d' : '0.5*f_vk0+0.4*sigma_d';
    calcul.push({
      titre: T('Cisaillement', 'Shear'),
      lignes: [
        ligne(T('Charge verticale favorable, 1,0 G', 'Favourable vertical load, 1.0 G'), 'N', 'N_fav', '(N_G+p_p)*L', x.NFav, 'kN', '6.2', 1),
        ligne(T('Moment en pied', 'Bottom moment'), 'M', 'M_V', 'V_Ed*bras_V', v.V * v.bras, 'kN·m', '6.2(3)', 2),
        ligne(T('Excentricité', 'Eccentricity'), 'e', 'e_V', 'M_V/N_fav', x.e, 'm', '6.2(3)', 3),
        ligne(T('Partie comprimée', 'Compressed length'), 'l_c', 'l_c', 'MAX(0,MIN(L,3*(L/2-e_V)))', x.lc, 'm', '6.2(3)', 2),
        ligne(T('Contrainte moyenne', 'Mean stress'), 'σ_d', 'sigma_d', 'IF(l_c>0,N_fav/(t*l_c)/1000,0)', x.sigma, 'N/mm²', '6.2(3)', 3),
        ligne(T('Résistance caractéristique au cisaillement', 'Characteristic shear strength'), 'f_vk', 'f_vk', `MIN(${brut},${plafond})`, x.fvk, 'N/mm²', '(3.5) · (3.6)', 3),
        ligne(T('Résistance de calcul au cisaillement', 'Design shear strength'), 'f_vd', 'f_vd', 'f_vk/gamma_M', x.fvd, 'N/mm²', '2.4.3', 3),
        ligne(T('Résistance au cisaillement', 'Shear resistance'), 'V_Rd', 'V_Rd', 'IF(l_c>0,f_vd*t*l_c*1000,0)', x.VRd, 'kN', '6.2', 1),
        ligne(T('Charge verticale maximale', 'Maximum vertical load'), 'N', 'N_max', 'N_b*L', NMax, 'kN', '6.2(5)', 1),
        ligne(T('Excentricité sous charge maximale', 'Eccentricity under maximum load'), 'e', 'e_max', 'M_V/N_max', eMax, 'm', '6.2(5)', 3),
        ...(finie
          ? [
              ligne(
                T('Sous charge maximale', 'Under maximum load'),
                'σ_max',
                'sigma_max',
                'IF(e_max<=L/6,N_max/(t*L)*(1+6*e_max/L)/1000,2*N_max/(3*t*(L/2-e_max))/1000)',
                x.sigmaMax,
                'N/mm²',
                '6.2(5)',
                2,
              ),
            ]
          : []),
      ],
    });
    verif('cisaillement', 'V_Ed', 'V_Rd', 'kN', 1);
    if (finie) verif('compression-lc', 'sigma_max', 'f_d', 'N/mm²', 2);
  }

  if (lat !== null && r.laterale !== null) {
    const x = r.laterale;
    const deuxBords = lat.appuis === 2;
    const calculable = deuxBords || lat.alpha2 !== null;
    const Nd = d.NG + pp / 2;
    calcul.push({
      titre: T('Charge latérale', 'Lateral load'),
      lignes: [
        ligne(T('Charge latérale de calcul', 'Design lateral load'), 'w_Ed', 'w_Ed', 'gamma_Q*w_k', x.wEd, 'kN/m²', '6.3.1', 2),
        ligne(T('Charge verticale favorable à mi-hauteur', 'Favourable vertical load at mid-height'), 'N_d', 'N_d', 'N_G+p_p/2', Nd, 'kN/m', '6.3.1(4)', 1),
        ligne(T('Contrainte favorable retenue', 'Favourable stress used'), 'σ_d', 'sigma_dx', 'MIN(N_d/t/1000,0.15*N_Rd_m/t/1000)', x.sigma, 'N/mm²', '6.3.1(4)', 3),
        ligne(T('Résistance de calcul en flexion, plan parallèle', 'Design flexural strength, parallel plane'), 'f_xd1', 'f_xd1', 'f_xk1/gamma_M', x.fxd1, 'N/mm²', '2.4.3', 3),
        ligne(T('Résistance de calcul avec contrainte favorable', 'Design strength with favourable stress'), 'f_xd1,app', 'f_xd1a', 'f_xd1+sigma_dx', x.fxd1App, 'N/mm²', '(6.17)', 3),
        ligne(T('Résistance de calcul en flexion, plan perpendiculaire', 'Design flexural strength, perpendicular plane'), 'f_xd2', 'f_xd2', 'f_xk2/gamma_M', x.fxd2, 'N/mm²', '2.4.3', 3),
        ligne(T('Module de flexion', 'Section modulus'), 'Z', 'Z_x', 'POWER(t,2)/6*1000000', x.Z * 1e6, 'cm³/m', '6.3.1', 0),
        ligne(T('Rapport d’orthotropie', 'Orthotropy ratio'), 'μ', 'mu', 'f_xd1a/f_xd2', x.mu, '-', 'annexe E', 2),
        ligne(T('Rapport h / L', 'Ratio h / L'), 'h/L', 'h_sur_L', 'h/L', x.hSurL, '-', 'annexe E', 2),
        ...(calculable
          ? [
              ligne(
                T('Moment de calcul', 'Design moment'),
                'M_Ed',
                'M_Ed',
                deuxBords ? 'w_Ed*POWER(h,2)/8' : 'alpha_2*w_Ed*POWER(L,2)',
                x.MEd,
                'kN·m/m',
                deuxBords ? '6.3.1' : '(5.18)',
                2,
              ),
              ligne(T('Moment résistant', 'Resisting moment'), 'M_Rd', 'M_Rd', deuxBords ? 'f_xd1a*Z_x/1000' : 'f_xd2*Z_x/1000', x.MRd, 'kN·m/m', '6.3.1', 2),
            ]
          : []),
      ],
    });
    if (calculable) verif('laterale', 'M_Ed', 'M_Rd', 'kN·m/m', 2);
  }

  return {
    cartouche,
    donnees: groupesDonnees.map((g) => ({ ...g, lignes: g.lignes.map((l) => ({ ...l, source: C(l.source) })) })),
    calcul: calcul.map((g) => ({ ...g, lignes: g.lignes.map((l) => ({ ...l, clause: C(l.clause) })) })),
    verifications: verifications.map((x) => ({ ...x, clause: C(x.clause) })),
  };
}
