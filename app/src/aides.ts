/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` d'un champ de la page. Texte [francais, anglais], lu au rendu dans la langue courante.
 * Une clause n'est citee que si elle figure dans la page ou le noyau, ou si elle est sure.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Mur ---
  t: ['Épaisseur du mur, en mètres. Par exemple 0,2 pour un mur de 20 cm.', 'Wall thickness, in metres. For example 0.2 for a 20 cm wall.'],
  h: ['Hauteur libre du mur, en mètres, entre les appuis de tête et de pied (plancher, dalle ou fondation).', 'Clear wall height, in metres, between the top and bottom supports (floor, slab or foundation).'],
  L: ['Longueur du mur, en mètres, entre ses bords verticaux.', 'Wall length, in metres, between its vertical edges.'],
  poids: ['Masse volumique du matériau, en kN/m³, pour le poids propre du mur. Ordre de grandeur : 18 à 22 pour une maçonnerie lourde, moins de 10 pour le béton cellulaire.', 'Unit weight of the material, in kN/m³, used for the self-weight of the wall. Order of magnitude: 18 to 22 for heavy masonry, below 10 for aerated concrete.'],
  appuis: ['Liaison en tête et en pied : dalle en béton armé (ρ₂ = 0,75) ou plancher en bois (ρ₂ = 1). Le coefficient ρ₂ dépend de cette liaison.', 'Connection at the top and bottom: reinforced concrete slab (ρ₂ = 0.75) or timber floor (ρ₂ = 1). The ρ₂ coefficient depends on this connection.'],
  bordsVerticaux: ['Nombre de bords verticaux maintenus, par exemple par un mur transversal. Chaque bord fait passer le coefficient de ρ₂ à ρ₃, puis ρ₄ (5.5.1.2).', 'Number of restrained vertical edges, for example held by a transverse wall. Each edge moves the coefficient from ρ₂ to ρ₃, then ρ₄ (5.5.1.2).'],
  // --- Matériaux ---
  famille: ['Nature de l’élément : terre cuite, silico-calcaire, béton, béton cellulaire, pierre. Elle fixe les valeurs tabulées de K, α, β et des résistances.', 'Type of masonry unit: clay, calcium silicate, concrete, autoclaved aerated concrete, manufactured or natural stone. It sets the tabulated values of K, α, β and the strengths.'],
  groupe: ['Groupe de l’élément selon sa proportion de vides : le groupe 1 est le moins perforé, le groupe 4 le plus perforé.', 'Unit group according to its void proportion: group 1 is the least perforated, group 4 the most perforated.'],
  fb: ['Résistance normalisée de l’élément, en N/mm². Ordre de grandeur : 5 à 40 pour les éléments courants.', 'Normalised compressive strength of the unit, in N/mm². Order of magnitude: 5 to 40 for common units.'],
  mortier: ['Type de mortier : usage courant, joint mince (colle) ou allégé. Il fixe K, α, β et les résistances tabulées.', 'Mortar type: general purpose, thin joint (adhesive) or lightweight. It sets K, α, β and the tabulated strengths.'],
  fm: ['Résistance normalisée du mortier, en N/mm². Elle sert aux valeurs tabulées de cisaillement et de flexion.', 'Normalised mortar strength, in N/mm². It is used for the tabulated shear and flexural strengths.'],
  jointsRemplis: ['Cocher si les joints verticaux sont remplis de mortier. Sinon, la résistance au cisaillement est réduite.', 'Tick if the vertical joints are filled with mortar. Otherwise the shear strength is reduced.'],
  jointLongitudinal: ['Cocher si un joint longitudinal traverse le mur, par exemple entre deux parois. K est alors multiplié par 0,8.', 'Tick if a longitudinal joint runs through the wall, for example between two leaves. K is then multiplied by 0.8.'],
  cellulaireLeger: ['Cocher pour un béton cellulaire de masse volumique sèche inférieure à 400 kg/m³. Sa résistance f<sub>xk2</sub> suit alors le 3.6.3.', 'Tick for autoclaved aerated concrete with a dry density below 400 kg/m³. Its f<sub>xk2</sub> then follows clause 3.6.3.'],
  K: ['Coefficient K de f<sub>k</sub> = K · f<sub>b</sub><sup>α</sup> · f<sub>m</sub><sup>β</sup>. Vide : valeur tabulée. Ordre de grandeur : 0,2 à 0,8.', 'Coefficient K in f<sub>k</sub> = K · f<sub>b</sub><sup>α</sup> · f<sub>m</sub><sup>β</sup>. Empty: tabulated value. Order of magnitude: 0.2 to 0.8.'],
  alpha: ['Exposant α de f<sub>b</sub> dans la formule de f<sub>k</sub>. 0,7 avec un mortier d’usage courant ; 0,85 avec un mortier de joint mince, sauf pour la terre cuite des groupes 2 et 3 (0,7).', 'Exponent α of f<sub>b</sub> in the f<sub>k</sub> formula. 0.7 with general purpose mortar; 0.85 with thin layer mortar, except for clay units of groups 2 and 3 (0.7).'],
  beta: ['Exposant β de f<sub>m</sub> dans la formule de f<sub>k</sub> : 0,3 pour un mortier courant, 0 pour un joint mince.', 'Exponent β of f<sub>m</sub> in the f<sub>k</sub> formula: 0.3 for general purpose mortar, 0 for a thin joint.'],
  fvk0: ['Résistance au cisaillement sous compression nulle, en N/mm². Ordre de grandeur : 0,1 à 0,4.', 'Shear strength at zero compression, in N/mm². Order of magnitude: 0.1 to 0.4.'],
  fxk1: ['Résistance caractéristique en flexion, en N/mm², lorsque la rupture passe par le joint de lit. Ordre de grandeur : 0,05 à 0,2.', 'Characteristic flexural strength, in N/mm², when failure passes through the bed joint. Order of magnitude: 0.05 to 0.2.'],
  fxk2: ['Résistance caractéristique en flexion, en N/mm², lorsque la rupture passe par les éléments et les joints verticaux. Ordre de grandeur : 0,1 à 0,4.', 'Characteristic flexural strength, in N/mm², when failure passes through the units and the vertical joints. Order of magnitude: 0.1 to 0.4.'],
  gammaM: ['Coefficient partiel de sécurité de la maçonnerie. Valeur par défaut : 2,2 (classe 3, catégorie I). À régler selon l’Annexe nationale.', 'Partial safety factor for masonry. Default: 2.2 (class 3, category I). Set it according to the National Annex.'],
  phi: ['Coefficient de fluage final φ∞, qui augmente l’excentricité des murs élancés. Valeur par défaut : 1,5.', 'Final creep coefficient φ∞, which increases the eccentricity of slender walls. Default: 1.5.'],
  KE: ['Rapport E / f<sub>k</sub> : module d’élasticité de la maçonnerie divisé par sa résistance caractéristique. Valeur par défaut : 1000.', 'Ratio E / f<sub>k</sub>: masonry elastic modulus divided by its characteristic strength. Default: 1000.'],
  lambdaC: ['Élancement au-delà duquel le fluage s’ajoute à l’excentricité du mur. Valeur par défaut : 15.', 'Slenderness above which creep adds to the wall eccentricity. Default: 15.'],
  // --- Charges en tête ---
  NG: ['Charge permanente en tête, en kN par mètre de mur, hors poids propre (ajouté par l’outil).', 'Permanent load at the top, in kN per metre of wall, excluding self-weight (added by the tool).'],
  NQ: ['Charge variable en tête, en kN par mètre de mur. Combinée à la charge permanente : 1,35 G + 1,5 Q.', 'Variable load at the top, in kN per metre of wall. Combined with the permanent load: 1.35 G + 1.5 Q.'],
  eTete: ['Excentricité de la charge en tête, en mm, signée dans le même repère qu’en pied. 0 pour une charge centrée.', 'Load eccentricity at the top, in mm, signed in the same frame as at the bottom. 0 for a centred load.'],
  ePied: ['Excentricité de la charge en pied, en mm, dans le même repère qu’en tête.', 'Load eccentricity at the bottom, in mm, in the same frame as at the top.'],
  // --- Charge concentrée ---
  Nc: ['Effort de calcul de la charge concentrée, en kN. 0 s’il n’y en a pas.', 'Design load of the concentrated load, in kN. 0 if there is none.'],
  ac: ['Longueur de la zone d’appui, dans le sens du mur, en mètres.', 'Length of the bearing area, along the wall, in metres.'],
  bc: ['Largeur de la zone d’appui, en mètres.', 'Width of the bearing area, in metres.'],
  a1: ['Distance de la charge au bord du mur, en mètres. Une charge près du bord se diffuse moins.', 'Distance from the load to the edge of the wall, in metres. A load near the edge spreads less.'],
  hc: ['Hauteur de maçonnerie sous la charge concentrée, en mètres. Elle contrôle la diffusion de la charge.', 'Height of masonry below the concentrated load, in metres. It controls how the load spreads.'],
  ec: ['Excentricité de la charge concentrée par rapport au milieu du mur, en mm, signée.', 'Eccentricity of the concentrated load from the middle of the wall, in mm, signed.'],
  // --- Contreventement ---
  V: ['Effort horizontal de calcul repris par le mur, en kN. 0 si le mur ne contreventionne pas.', 'Design horizontal force carried by the wall, in kN. 0 if the wall does not provide bracing.'],
  bras: ['Distance, en mètres, entre le point d’application de l’effort horizontal et la section étudiée.', 'Distance, in metres, between the point where the horizontal force applies and the section studied.'],
  // --- Charge latérale ---
  wk: ['Charge latérale caractéristique, en kN/m², perpendiculaire au mur, par exemple le vent. 0 s’il n’y en a pas.', 'Characteristic lateral load, in kN/m², perpendicular to the wall, for example wind. 0 if there is none.'],
  appuisLat: ['Bords qui retiennent le panneau : tête et pied seulement, un bord vertical de plus (3 bords), ou les deux bords verticaux (4 bords).', 'Edges that hold the panel: top and bottom only, one vertical edge more (3 edges), or both vertical edges (4 edges).'],
  alpha2: ['Coefficient α₂ de l’annexe E, pour un panneau retenu sur 3 ou 4 bords. Il dépend de μ et du rapport entre hauteur et longueur.', 'Coefficient α₂ from annex E, for a panel held on 3 or 4 edges. It depends on μ and on the height-to-length ratio.'],
  cumulVent: ['Ajoute l’excentricité due au vent à la charge verticale (6.4.2).', 'Adds the eccentricity due to wind to the vertical load (6.4.2).'],
  psi0: ['Coefficient ψ₀ de la charge de vent combinée à la charge verticale. Valeur courante : 0,6.', 'Coefficient ψ₀ of the wind load combined with the vertical load. Common value: 0.6.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);
