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

const produccion =
  process.env.NODE_ENV === 'production';

const databaseUrl = process.env.DATABASE_URL;

const claveAdmin = produccion
  ? process.env.SEED_ADMIN_PASSWORD
  : 'Admin12345';

if (produccion) {
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL es obligatoria en produccion',
    );
  }

  const url = new URL(databaseUrl);

  if (!url.hostname.endsWith('.neon.tech')) {
    throw new Error(
      'El destino de produccion debe ser Neon',
    );
  }

  if (
    !claveAdmin ||
    claveAdmin.length < 16 ||
    Buffer.byteLength(claveAdmin, 'utf8') > 72
  ) {
    throw new Error(
      'Configura una contraseña segura mediante SEED_ADMIN_PASSWORD',
    );
  }
} else if (databaseUrl) {
  throw new Error(
    'No se permite ejecutar el seed de desarrollo con DATABASE_URL',
  );
}

const app =
  await NestFactory.createApplicationContext(
    AppModule,
  );

try {
  const ds = app.get(DataSource);

  await ds.transaction(async (manager) => {
    if (produccion) {
      await manager.query(
        'LOCK TABLE fotos_etiquetas, fotos, etiquetas, albumes, usuarios IN SHARE ROW EXCLUSIVE MODE',
      );

      const cantidades = await Promise.all([
        manager.getRepository(Foto).count(),
        manager.getRepository(Album).count(),
        manager.getRepository(Etiqueta).count(),
        manager.getRepository(Usuario).count(),
      ]);

      if (cantidades.some((cantidad) => cantidad > 0)) {
        throw new Error(
          'La base de produccion contiene datos. Seed cancelado.',
        );
      }
    } else {
      await manager.query(
        'TRUNCATE fotos_etiquetas, fotos, etiquetas, albumes, usuarios RESTART IDENTITY CASCADE',
      );
    }

    const albumes = await manager
      .getRepository(Album)
      .save(
        [
          'Viajes',
          'Guayaquil',
          'Naturaleza',
        ].map((nombre) => ({ nombre })),
      );

    const etiquetas = await manager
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
      claveAdmin!,
      10,
    );

    await manager.getRepository(Usuario).save({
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
      await manager.getRepository(Foto).save({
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
  });

  console.log('Seed completado correctamente');
  console.log('Ambiente:', produccion ? 'Produccion' : 'Desarrollo');
  console.log('3 albumes, 6 etiquetas y 20 fotos');
  console.log('Administrador: admin@album.com');
} finally {
  await app.close();
}