import { formaterPourcentage, libelleFiabilite } from '@/lib/affichage';
import type { LigneCible } from '@/lib/types';
import { BarreFourchette } from './BarreFourchette';

interface Props {
  cibles: LigneCible[];
  sirenSelectionne: string | null;
  surSelection: (siren: string) => void;
}

export function TableauCibles({ cibles, sirenSelectionne, surSelection }: Props) {
  return (
    <table className="tableau">
      <thead>
        <tr>
          <th>Cible</th>
          <th>Score</th>
          <th>Fourchette</th>
          <th>Fiabilité</th>
          <th>Calcul</th>
        </tr>
      </thead>
      <tbody>
        {cibles.map((cible) => (
          <tr
            key={cible.siren}
            className={cible.siren === sirenSelectionne ? 'ligne selectionnee' : 'ligne'}
            onClick={() => surSelection(cible.siren)}
          >
            <td>
              <button className="lien-ligne" onClick={() => surSelection(cible.siren)}>
                {cible.nom}
              </button>
              <div className="secondaire">{cible.siren}</div>
            </td>
            <td className="score">
              {cible.score === null ? (
                <span className="score-vide">Non calculable</span>
              ) : (
                formaterPourcentage(cible.score)
              )}
            </td>
            <td>
              <BarreFourchette
                score={cible.score}
                scoreMin={cible.scoreMin}
                scoreMax={cible.scoreMax}
              />
            </td>
            <td>
              <span className={`badge badge-${cible.fiabilite}`}>
                {libelleFiabilite(cible.fiabilite)}
              </span>
              {cible.incompletPour && (
                <div className="alerte-source">Source indisponible</div>
              )}
            </td>
            <td className="secondaire">{cible.texte}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
