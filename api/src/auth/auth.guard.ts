import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import type { Request } from 'express';
import { entiteParJeton } from './utilisateurs.js';

export type RequeteAuthentifiee = Request & { entite: string };

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const requete = context.switchToHttp().getRequest<RequeteAuthentifiee>();
    const [type, jeton] = (requete.headers.authorization ?? '').split(' ');
    const entite = type === 'Bearer' ? entiteParJeton[jeton] : undefined;
    if (!entite) throw new UnauthorizedException('Jeton manquant ou invalide');
    requete.entite = entite;
    return true;
  }
}

export const Entite = createParamDecorator(
  (_donnee: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest<RequeteAuthentifiee>().entite,
);
