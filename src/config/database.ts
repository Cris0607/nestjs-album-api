import type { DataSourceOptions } from 'typeorm';
import { fileURLToPath } from 'node:url';

import { Foto } from '../fotos/entities/foto.entity.js';
import { Etiqueta } from '../fotos/entities/etiqueta.entity.js';
import { Album } from '../albumes/entities/album.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';

export function opcionesBD(
  env = process.env,
): DataSourceOptions {
  const produccion =
    env.NODE_ENV === 'production';

  const directorioMigraciones = fileURLToPath(
    new URL('../migrations/', import.meta.url),
  ).replace(/\\/g, '/');

  return {
    type: 'postgres',

    ...(env.DATABASE_URL
      ? {
          url: env.DATABASE_URL,
          ssl: {
            rejectUnauthorized: true,
          },
        }
      : {
          host: env.DB_HOST,
          port: Number(env.DB_PORT ?? 5432),
          username: env.DB_USER,
          password: env.DB_PASSWORD,
          database: env.DB_NAME,
        }),

    entities: [
      Foto,
      Etiqueta,
      Album,
      Usuario,
    ],

    migrations: [
      `${directorioMigraciones}*.js`,
    ],

    synchronize: !produccion,

    migrationsRun: produccion,
  };
}