import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class ImportGithubDto {
  @IsString()
  @IsNotEmpty()
  url: string;

  @IsOptional()
  @IsString()
  category?: string;
}