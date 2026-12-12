import {
  formaterValeur,
  libelleCritere,
  libelleOrigine,
  libelleStatut,
} from '@/lib/affichage';
import type { DetailCible } from '@/lib/types';

interface Props {
  detail: DetailCible;
  occupe: boolean;
  message: string | null;
  surEnrichir: () => void;
  surRecalculer: () => void;
  surFermer: () => void;
}

export function Volet({ detail, occupe, message, surEnrichir, surRecalculer, surFermer }: Props) {
  return (
    <aside className="volet" aria-label={`Détail de ${detail.nom}`}>
      <div className="volet-entete">
        <div>
          <h2>{detail.nom}</h2>
          <div className="secondaire">
            {detail.siren} · {detail.entite}
          </div>
        </div>
        <button onClick={surFermer} aria-label="Fermer le volet">
          ✕
        </button>
      </div>

      <p className="phrase-officielle">{detail.resultat.texte}</p>
      {detail.resultat.incompletPour && (
        <p className="alerte-source">
          Score incomplet : le registre était indisponible au dernier essai.
        </p>
      )}

      <div className="actions">
        <button onClick={surEnrichir} disabled={occupe}>
          Enrichir
        </button>
        <button onClick={surRecalculer} disabled={occupe}>
          Recalculer
        </button>
      </div>
      {message && <p className="message" role="status">{message}</p>}

      <table className="criteres">
        <thead>
          <tr>
            <th>Critère</th>
            <th>Statut</th>
            <th>Valeur</th>
            <th>Origine</th>
          </tr>
        </thead>
        <tbody>
          {detail.criteres.map((c) => (
            <tr key={c.critere}>
              <td>
                {libelleCritere(c.critere)}
                <div className="secondaire">poids {c.poids}</div>
              </td>
              <td>
                <span className={`statut statut-${c.statut}`}>{libelleStatut(c.statut)}</span>
              </td>
              <td>{formaterValeur(c.critere, c.valeur)}</td>
              <td>{libelleOrigine(c.origine, c.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </aside>
  );
}
