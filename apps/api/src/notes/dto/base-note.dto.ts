import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsNotEmpty,
  IsString,
  IsUUID,
  IsBoolean,
  IsOptional,
  Validate,
  ValidateNested,
} from 'class-validator';
import { PROPERTY_LIMITS } from '@sync-notes/shared';
import {
  NotePropertyDto,
  UniquePropertyNamesConstraint,
} from './note-property.dto';

export class BaseNoteDto {
  @IsUUID()
  @IsNotEmpty()
  id!: string; // This will be generated on the client side

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  folderId!: string | null;

  @IsString()
  @IsNotEmpty()
  content!: string; // To Map seamlessly to Prisma's native JSON typing

  @IsString()
  searchContent!: string;

  @IsDate()
  @Type(() => Date)
  updatedAt!: Date;

  @IsBoolean()
  isDeleted!: boolean;

  // Whole array; replaces the stored one on update.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PROPERTY_LIMITS.propertiesPerNote)
  @Validate(UniquePropertyNamesConstraint)
  @ValidateNested({ each: true })
  @Type(() => NotePropertyDto)
  properties?: NotePropertyDto[];
}
