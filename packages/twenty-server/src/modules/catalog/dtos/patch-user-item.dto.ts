import { IsBoolean, IsOptional } from 'class-validator';

export class PatchUserItemDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  installed?: boolean;
}