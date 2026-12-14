import {
  IsString, IsOptional, IsInt, IsBoolean, IsDateString, Min, Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateScheduleDto {
  @ApiProperty({ example: 'Morning Drive' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'O melhor do rock para começar o dia' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'ID do DJ responsável' })
  @IsOptional()
  @IsString()
  djId?: string;

  @ApiProperty({ example: 1, description: '0=Dom, 1=Seg ... 6=Sab' })
  @IsInt()
  @Min(0)
  @Max(6)
  @Transform(({ value }) => parseInt(value))
  dayOfWeek: number;

  @ApiProperty({ example: '08:00' })
  @IsString()
  startTime: string;

  @ApiProperty({ example: '10:00' })
  @IsString()
  endTime: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isRecurring?: boolean;

  @ApiPropertyOptional({ example: '2026-12-25T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  overrideDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional({ description: 'Playlist do painel que entra no ar neste horário (sincronizada com o AzuraCast)' })
  @IsOptional()
  @IsString()
  playlistId?: string;
}

export class UpdateScheduleDto extends PartialType(CreateScheduleDto) {}
