import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../db/database.module.js';
import { cibles } from '../db/schema.js';

export type Cible = typeof cibles.$inferSelect;

@Injectable()
export class CiblesService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async trouverPourEntite(siren: string, entite: string): Promise<Cible> {
    const [cible] = await this.db
      .select()
      .from(cibles)
      .where(eq(cibles.siren, siren));
    if (!cible) throw new NotFoundException(`Cible inconnue : ${siren}`);
    if (cible.entite !== entite) {
      throw new ForbiddenException("Cette cible appartient à une autre entité");
    }
    return cible;
  }
}
