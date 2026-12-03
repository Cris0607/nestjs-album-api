import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  ILike,
  In,
  Repository,
} from 'typeorm';

import type { UsuarioJwt } from '../auth/usuario-actual.decorator.js';
import { Rol } from '../usuarios/entities/usuario.entity.js';

import { CreateFotoDto } from './dto/create-foto.dto.js';
import { UpdateFotoDto } from './dto/update-foto.dto.js';
import { Etiqueta } from './entities/etiqueta.entity.js';
import { Foto } from './entities/foto.entity.js';

export interface FiltroFotos {
  min: number;
  max: number;
  q?: string;
  page: number;
  limit: number;
  etiqueta?: string;
  orden?: 'asc' | 'desc';
}

@Injectable()
export class FotosService {
  constructor(
    @InjectRepository(Foto)
    private readonly fotosRepo: Repository<Foto>,

    @InjectRepository(Etiqueta)
    private readonly etiquetasRepo: Repository<Etiqueta>,
  ) {}

  async findAll({
    min,
    max,
    q,
    page,
    limit,
    etiqueta,
    orden,
  }: FiltroFotos) {
    const [data, total] =
      await this.fotosRepo.findAndCount({
        where: {
          calificacion: Between(min, max),

          ...(q && {
            titulo: ILike(`%${q}%`),
          }),

          ...(etiqueta && {
            etiquetas: {
              texto: etiqueta,
            },
          }),
        },

        relations: {
          album: true,
          etiquetas: true,
          autor: true,
        },

        order: orden
          ? {
              calificacion:
                orden === 'asc'
                  ? 'ASC'
                  : 'DESC',
            }
          : {
              id: 'ASC',
            },

        skip: (page - 1) * limit,
        take: limit,
      });

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findOne(id: number): Promise<Foto> {
    const foto =
      await this.fotosRepo.findOne({
        where: { id },

        relations: {
          album: true,
          etiquetas: true,
          autor: true,
        },
      });

    if (!foto) {
      throw new NotFoundException(
        `Foto ${id} no encontrada`,
      );
    }

    return foto;
  }

  async create(
    {
      albumId,
      etiquetas,
      ...datos
    }: CreateFotoDto,
    autorId: number,
  ) {
    const foto =
      this.fotosRepo.create({
        ...datos,

        album: albumId
          ? { id: albumId }
          : null,

        etiquetas:
          await this.buscarOCrearEtiquetas(
            etiquetas,
          ),

        autor: {
          id: autorId,
        } as Foto['autor'],
      });

    const guardada =
      await this.fotosRepo.save(foto);

    return this.findOne(guardada.id);
  }

  async update(
    id: number,
    {
      albumId,
      etiquetas,
      ...datos
    }: UpdateFotoDto,
    usuario: UsuarioJwt,
  ) {
    const foto = await this.findOne(id);

    const esAutor =
      foto.autor?.id === usuario.sub;

    const esAdmin =
      usuario.rol === Rol.ADMIN;

    if (!esAutor && !esAdmin) {
      throw new ForbiddenException(
        'Solo el autor o un administrador puede editar esta foto',
      );
    }

    Object.assign(foto, datos);

    if (albumId !== undefined) {
      foto.album = albumId
        ? ({ id: albumId } as Foto['album'])
        : null;
    }

    if (etiquetas) {
      foto.etiquetas =
        await this.buscarOCrearEtiquetas(
          etiquetas,
        );
    }

    await this.fotosRepo.save(foto);

    return this.findOne(id);
  }

  async remove(
    id: number,
  ): Promise<void> {
    const foto = await this.findOne(id);

    await this.fotosRepo.remove(foto);
  }

  private async buscarOCrearEtiquetas(
    textos: string[] = [],
  ) {
    const limpios = [
      ...new Set(
        textos.map((texto) =>
          texto.trim().toLowerCase(),
        ),
      ),
    ];

    if (limpios.length === 0) {
      return [];
    }

    const existentes =
      await this.etiquetasRepo.findBy({
        texto: In(limpios),
      });

    const nuevas = limpios
      .filter(
        (texto) =>
          !existentes.some(
            (etiqueta) =>
              etiqueta.texto === texto,
          ),
      )
      .map((texto) =>
        this.etiquetasRepo.create({
          texto,
        }),
      );

    const nuevasGuardadas =
      nuevas.length > 0
        ? await this.etiquetasRepo.save(
            nuevas,
          )
        : [];

    return [
      ...existentes,
      ...nuevasGuardadas,
    ];
  }
}