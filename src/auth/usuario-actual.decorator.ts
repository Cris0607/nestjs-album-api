import {
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

export interface UsuarioJwt {
  sub: number;
  email: string;
  rol: string;
}

export const UsuarioActual = createParamDecorator(
  (
    _data: unknown,
    ctx: ExecutionContext,
  ): UsuarioJwt => {
    const request = ctx.switchToHttp().getRequest();

    return request.usuario;
  },
);