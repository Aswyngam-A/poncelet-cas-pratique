import { formaterPourcentage, texteFourchette } from '@/lib/affichage';

interface Props {
  score: number | null;
  scoreMin: number;
  scoreMax: number;
}

export function BarreFourchette({ score, scoreMin, scoreMax }: Props) {
  return (
    <div className="fourchette">
      <div className="barre" role="img" aria-label={texteFourchette(scoreMin, scoreMax)}>
        <div
          className="plage"
          style={{ left: `${scoreMin}%`, width: `${scoreMax - scoreMin}%` }}
        />
        {score !== null && (
          <div className="repere" style={{ left: `${score}%` }} title={formaterPourcentage(score)} />
        )}
      </div>
      <span className="fourchette-texte">{texteFourchette(scoreMin, scoreMax)}</span>
    </div>
  );
}
