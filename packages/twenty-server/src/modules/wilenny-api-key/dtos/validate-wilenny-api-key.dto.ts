import { IsNotEmpty, IsString } from 'class-validator';

export class ValidateWilennyApiKeyDto {
  @IsString()
  @IsNotEmpty()
  key: string;
}
