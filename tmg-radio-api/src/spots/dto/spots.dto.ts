import {
  IsString, IsOptional, IsInt, Min, Max, IsDateString, IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateSpotDto {
  @ApiProperty({ example: 'Spot Loja do João' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Loja do João' })
  @IsString()
  advertiser: string;

  @ApiPropertyOptional({ example: 30, description: 'Intervalo em minutos entre exibições' })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(120)
  @Transform(({ value }) => parseInt(value))
  intervalMinutes?: number;

  @ApiPropertyOptional({ example: '2026-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  endsAt?: string;
}

export class UpdateSpotDto extends PartialType(CreateSpotDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;
}
