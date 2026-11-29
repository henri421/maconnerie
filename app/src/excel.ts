/**
 * Classeur Excel du calcul courant (fiche 11.3). Module PUR : la description
 * vient du noyau (`classeurMaconnerie`), la mise en page d'aedificium-ui ; ici,
 * seulement le cartouche, la traduction et le nom du fichier.
 */

import { classeurDeCalcul, nomDeFichierXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurMaconnerie } from '../../src/formules';
import { T, type Calcul, type Resultat } from './form';
import { titreVerification } from './vue';
import { VERSION_OUTIL } from './version';

export const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Classeur dans la langue courante (les libelles passent par `T`). */
export function classeurDuCalcul(c: Calcul, r: Resultat, infos: { titre: string; projet: string; element: string; date: string }): ClasseurCalcul {
  const cartouche: CartoucheXlsx = {
    titre: infos.titre,
    projet: infos.projet,
    element: infos.element.trim() === '' ? T('Mur', 'Wall') : infos.element,
    outil: 'maconnerie',
    version: VERSION_OUTIL,
    norme: 'EN 1996-1-1:2005+A1:2012',
    date: infos.date,
  };
  return classeurMaconnerie(c, r, cartouche, { T, titreVerification });
}

/** Octets et nom du fichier. */
export function fichierExcel(c: ClasseurCalcul): { nom: string; octets: Uint8Array } {
  return { nom: nomDeFichierXlsx('maconnerie', c.cartouche.element, 'ec6', c.cartouche.date), octets: classeurDeCalcul(c) };
}
