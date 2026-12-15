import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateWilennyApiKeyDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  // 1, 2 or 3. The service rejects any other value and records level
  // changes in the server log.
  @IsOptional()
  @IsInt()
  @Min(1)
  permissionLevel?: number;
}
