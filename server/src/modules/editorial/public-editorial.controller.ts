import { Controller, Get, Query } from '@nestjs/common';
import { EditorialService } from './editorial.service';

@Controller('editorial/articles')
export class PublicEditorialController {
  constructor(private readonly editorial: EditorialService) {}

  @Get()
  listPublished(
    @Query('q') search?: string,
    @Query('category') category?: string,
  ) {
    return this.editorial.listPublished(search, category);
  }
}
