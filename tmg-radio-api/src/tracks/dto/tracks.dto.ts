import { IsString, IsOptional, IsInt } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateTrackDto {
  @ApiProperty({ example: 'Bohemian Rhapsody' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Queen' })
  @IsString()
  artist: string;

  @ApiPropertyOptional({ example: 'A Night at the Opera' })
  @IsOptional()
  @IsString()
  album?: string;

  @ApiPropertyOptional({ example: 'Rock' })
  @IsOptional()
  @IsString()
  genre?: string;
}

export class UpdateTrackDto extends PartialType(CreateTrackDto) {}

export class TrackQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() genre?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() artist?: string;
}
