import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest';

import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/app.setup.js';

describe('API de fotos (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    if (process.env.DB_NAME !== 'album_test') {
      throw new Error(
        'Las pruebas deben ejecutarse sobre album_test',
      );
    }

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();

    configurarApp(app);

    await app.init();

    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@album.com',
        password: 'Admin12345',
      })
      .expect(200);

    token = res.body.access_token;

    expect(token).toBeTypeOf('string');
    expect(token.length).toBeGreaterThan(0);
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/fotos con paginacion -> 200', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/fotos?page=1&limit=5')
      .expect(200);

    expect(res.body.data).toHaveLength(5);
    expect(res.body.total).toBeGreaterThanOrEqual(5);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(5);
  });

  it('GET /api/fotos/999999 -> 404', async () => {
    await request(app.getHttpServer())
      .get('/api/fotos/999999')
      .expect(404);
  });

  it('POST /api/fotos sin token -> 401', async () => {
    await request(app.getHttpServer())
      .post('/api/fotos')
      .send({})
      .expect(401);
  });

  it('POST /api/fotos con datos invalidos -> 400', async () => {
    await request(app.getHttpServer())
      .post('/api/fotos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        titulo: '',
        calificacion: 9,
        ruta: 'no-es-url',
      })
      .expect(400);
  });

  it('Crear y eliminar foto como admin -> 201 y 204', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/fotos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        titulo: 'Foto de prueba E2E',
        calificacion: 4.5,
        ruta: 'https://picsum.photos/id/1018/600/400',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.titulo).toBe('Foto de prueba E2E');
    expect(res.body.calificacion).toBe(4.5);

    const id = res.body.id;

    await request(app.getHttpServer())
      .delete(`/api/fotos/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });
});