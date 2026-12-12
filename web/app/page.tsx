'use client';

import { useEffect, useState } from 'react';
import { TableauCibles } from '@/components/TableauCibles';
import { Volet } from '@/components/Volet';
import { messageEnrichissement } from '@/lib/affichage';
import {
  detaillerCible,
  enrichirCible,
  listerCibles,
  recalculerCible,
} from '@/lib/api';
import type { DetailCible, LigneCible, Utilisateur } from '@/lib/types';

const utilisateurs: Utilisateur[] = ['Horus', 'Strong'];

export default function Page() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur>('Horus');
  const [cibles, setCibles] = useState<LigneCible[]>([]);
  const [siren, setSiren] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailCible | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const [rechargement, setRechargement] = useState(0);

  useEffect(() => {
    let annule = false;
    listerCibles(utilisateur)
      .then((lignes) => {
        if (annule) return;
        setCibles(lignes);
        setErreur(null);
      })
      .catch((e: unknown) => {
        if (!annule) setErreur(e instanceof Error ? e.message : 'Erreur inconnue');
      });
    return () => {
      annule = true;
    };
  }, [utilisateur, rechargement]);

  useEffect(() => {
    if (!siren) return;
    let annule = false;
    detaillerCible(utilisateur, siren)
      .then((resultat) => {
        if (!annule) setDetail(resultat);
      })
      .catch((e: unknown) => {
        if (!annule) setErreur(e instanceof Error ? e.message : 'Erreur inconnue');
      });
    return () => {
      annule = true;
    };
  }, [utilisateur, siren, rechargement]);

  const changerUtilisateur = (nouveau: Utilisateur) => {
    setUtilisateur(nouveau);
    setSiren(null);
    setDetail(null);
    setMessage(null);
  };

  const choisir = (nouveauSiren: string) => {
    setMessage(null);
    setSiren(nouveauSiren);
  };

  const agir = async (action: () => Promise<string>) => {
    if (!siren) return;
    setOccupe(true);
    try {
      const messageSucces = await action();
      setRechargement((n) => n + 1);
      setMessage(messageSucces);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setOccupe(false);
    }
  };

  return (
    <main className="page">
      <header className="entete">
        <h1>Cibles d&apos;acquisition</h1>
        <div className="choix-utilisateur" role="group" aria-label="Utilisateur">
          {utilisateurs.map((nom) => (
            <button
              key={nom}
              className={nom === utilisateur ? 'actif' : ''}
              aria-pressed={nom === utilisateur}
              onClick={() => changerUtilisateur(nom)}
            >
              {nom}
            </button>
          ))}
        </div>
      </header>

      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      <div className="contenu">
        <TableauCibles cibles={cibles} sirenSelectionne={siren} surSelection={choisir} />
        {detail && siren === detail.siren && (
          <Volet
            detail={detail}
            occupe={occupe}
            message={message}
            surEnrichir={() =>
              agir(async () => {
                const detailEnrichi = await enrichirCible(utilisateur, siren);
                return messageEnrichissement(detailEnrichi.statutRegistre);
              })
            }
            surRecalculer={() =>
              agir(async () => {
                await recalculerCible(utilisateur, siren);
                return 'Nouveau calcul enregistré.';
              })
            }
            surFermer={() => {
              setSiren(null);
              setDetail(null);
            }}
          />
        )}
      </div>
    </main>
  );
}
