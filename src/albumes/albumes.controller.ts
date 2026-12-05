import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { AlbumesService } from './albumes.service.js';
import { CreateAlbumDto } from './dto/create-album.dto.js';
import { UpdateAlbumDto } from './dto/update-album.dto.js';

import { Public, Roles } from '../auth/decorators.js';
import { Rol } from '../usuarios/entities/usuario.entity.js';

@ApiTags('albumes')
@Controller('albumes')
export class AlbumesController {
  constructor(
    private readonly albumesService: AlbumesService,
  ) {}

  @Public()
  @Get()
  findAll() {
    return this.albumesService.findAll();
  }

  @Public()
  @Get(':id/fotos')
  findFotos(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.albumesService.findFotos(id);
  }

  @ApiBearerAuth()
  @Roles(Rol.ADMIN)
  @Post()
  create(
    @Body() dto: CreateAlbumDto,
  ) {
    return this.albumesService.create(dto);
  }

  @ApiBearerAuth()
  @Roles(Rol.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAlbumDto,
  ) {
    return this.albumesService.update(id, dto);
  }

  @ApiBearerAuth()
  @Roles(Rol.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.albumesService.remove(id);
  }
}