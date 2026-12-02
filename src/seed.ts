import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import bcrypt from 'bcryptjs';

import { AppModule } from './app.module.js';
import { Foto } from './fotos/entities/foto.entity.js';
import { Album } from './albumes/entities/album.entity.js';
import { Etiqueta } from './fotos/entities/etiqueta.entity.js';
import {
  Rol,
  Usuario,
} from './usuarios/entities/usuario.entity.js';

const app =
  await NestFactory.createApplicationContext(
    AppModule,
  );

const ds = app.get(DataSource);

await ds.query(
  'TRUNCATE fotos_etiquetas, fotos, etiquetas, albumes, usuarios RESTART IDENTITY CASCADE',
);

const albumes = await ds
  .getRepository(Album)
  .save(
    [
      'Viajes',
      'Guayaquil',
      'Naturaleza',
    ].map((nombre) => ({ nombre })),
  );

const etiquetas = await ds
  .getRepository(Etiqueta)
  .save(
    [
      'playa',
      'ciudad',
      'noche',
      'cielo',
      'montaña',
      'río',
    ].map((texto) => ({ texto })),
  );

const passwordAdmin = await bcrypt.hash(
  'Admin12345',
  10,
);

await ds.getRepository(Usuario).save({
  nombre: 'Administrador',
  email: 'admin@album.com',
  password: passwordAdmin,
  rol: Rol.ADMIN,
});

const azar = <T>(lista: T[]) =>
  lista[
    Math.floor(Math.random() * lista.length)
  ];

for (let i = 1; i <= 20; i++) {
  await ds.getRepository(Foto).save({
    titulo: `Foto ${i}`,
    calificacion:
      Math.round(Math.random() * 50) / 10,
    ruta: `https://picsum.photos/id/${i * 10}/600/400`,
    album: azar(albumes),
    etiquetas: [
      ...new Set([
        azar(etiquetas),
        azar(etiquetas),
      ]),
    ],
  });
}

console.log(
  '✓ Seed con relaciones y usuario admin completado',
);

await app.close();