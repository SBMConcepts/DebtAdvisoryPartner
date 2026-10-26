import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
  IsInt,
  Min,
} from 'class-validator';
import { AuthGuard, CurrentActor, Roles } from '../auth/auth.guard';
import type { AuthActor } from '../auth/auth-policy';
import { EditorialService } from './editorial.service';

export class ArticleDraftDto {
  @IsIn(['ARTICLE'])
  type!: 'ARTICLE';

  @IsString()
  @Length(8, 140)
  title!: string;

  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @MaxLength(160)
  slug!: string;

  @IsString()
  @Length(20, 300)
  summary!: string;

  @IsString()
  @Length(1, 80)
  category!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @Length(1, 20000, { each: true })
  articleBody!: string[];
}

export class ReviewDto {
  @IsIn(['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'])
  decision!: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  notes?: string;
}

export class UpdateArticleDraftDto extends ArticleDraftDto {
  @IsInt()
  @Min(1)
  revision!: number;
}

export class SubmitArticleDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  revision!: number;
}

@Controller('editorial')
@UseGuards(AuthGuard)
export class EditorialController {
  constructor(private readonly editorial: EditorialService) {}

  @Get('workspace')
  getWorkspace(@CurrentActor() actor: AuthActor) {
    return this.editorial.getWorkspace(actor);
  }

  @Get('submissions')
  list(@CurrentActor() actor: AuthActor) {
    return this.editorial.listOwn(actor);
  }

  @Get('review-queue')
  @Roles('ADMIN', 'EDITOR')
  queue() {
    return this.editorial.reviewQueue();
  }

  @Get('submissions/:id')
  read(@CurrentActor() actor: AuthActor, @Param('id') id: string) {
    return this.editorial.read(actor, id);
  }

  @Post('articles')
  create(@CurrentActor() actor: AuthActor, @Body() input: ArticleDraftDto) {
    return this.editorial.createDraft(actor, input);
  }

  @Post('submissions/:id/submit')
  submit(
    @CurrentActor() actor: AuthActor,
    @Param('id') id: string,
    @Body() input: SubmitArticleDto,
  ) {
    return this.editorial.submitForReview(actor, id, input.revision);
  }

  @Patch('submissions/:id')
  update(
    @CurrentActor() actor: AuthActor,
    @Param('id') id: string,
    @Body() input: UpdateArticleDraftDto,
  ) {
    return this.editorial.updateDraft(actor, id, input);
  }

  @Post('submissions/:id/review')
  @Roles('ADMIN', 'EDITOR')
  review(
    @CurrentActor() actor: AuthActor,
    @Param('id') id: string,
    @Body() input: ReviewDto,
  ) {
    return this.editorial.review(actor, id, input.decision, input.notes);
  }

  @Post('submissions/:id/publish')
  @Roles('ADMIN', 'EDITOR')
  publish(@CurrentActor() actor: AuthActor, @Param('id') id: string) {
    return this.editorial.publish(actor, id);
  }
}
