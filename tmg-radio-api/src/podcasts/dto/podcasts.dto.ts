import {
  IsString, IsOptional, IsInt, IsBoolean, Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateEpisodeDto {
  @ApiProperty({ example: 'Ep. 42 — Os melhores de 2026' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Resumo do que rolou no episódio...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Morning Drive' })
  @IsString()
  showName: string;

  @ApiPropertyOptional({ description: 'ID do DJ/locutor' })
  @IsOptional()
  @IsString()
  djId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => parseInt(value))
  season?: number;

  @ApiPropertyOptional({ example: 42 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Transform(({ value }) => parseInt(value))
  episodeNumber?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isPublished?: boolean;
}

export class UpdateEpisodeDto extends PartialType(CreateEpisodeDto) {}

export class EpisodeQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() showName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() djId?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt()
  @Transform(({ value }) => parseInt(value)) page?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt()
  @Transform(({ value }) => parseInt(value)) limit?: number;
}
