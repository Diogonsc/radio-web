import { IsString, IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { PlaylistType } from '../../common/types/prisma-enums';

export class CreatePlaylistDto {
  @ApiProperty({ example: 'Hits do Verão' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ enum: PlaylistType, default: PlaylistType.GENERAL })
  @IsOptional()
  @IsEnum(PlaylistType)
  type?: PlaylistType;

  @ApiPropertyOptional({ example: 1, minimum: 1, maximum: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  weight?: number;
}

export class UpdatePlaylistDto extends PartialType(CreatePlaylistDto) {}

export class AddTrackToPlaylistDto {
  @ApiProperty()
  @IsString()
  trackId: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  order?: number;
}
