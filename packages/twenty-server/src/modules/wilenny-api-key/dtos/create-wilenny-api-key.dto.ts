import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWilennyApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  // Accepted for forward compatibility but ignored: a key is always born
  // at level 1. Raising the level is a separate, explicit update.
  @IsOptional()
  permissionLevel?: number;
}
