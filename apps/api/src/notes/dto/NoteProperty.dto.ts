import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Validate,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import {
  normalizePropertyName,
  OPTION_COLORS,
  PROPERTY_LIMITS,
  PROPERTY_TYPES,
  propertyValueError,
  type OptionColor,
  type PropertyType,
  type PropertyValue,
} from '@sync-notes/shared';

function trimString({ value }: TransformFnParams): unknown {
  const raw: unknown = value;
  return typeof raw === 'string' ? raw.trim() : raw;
}

/**
 * `value` is validated by one constraint that switches on the sibling `type`.
 * Stacking `@ValidateIf` per type does not work: `@ValidateIf` gates every
 * validator on the property, so one false condition skips them all.
 */
@ValidatorConstraint({ name: 'propertyValue' })
export class PropertyValueConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    return propertyValueError(args.object as NotePropertyDto) === null;
  }

  defaultMessage(args: ValidationArguments): string {
    return (
      propertyValueError(args.object as NotePropertyDto) ?? 'invalid value'
    );
  }
}

/** Names unique per note (trimmed, case-insensitive). */
@ValidatorConstraint({ name: 'uniquePropertyNames' })
export class UniquePropertyNamesConstraint implements ValidatorConstraintInterface {
  validate(properties: unknown): boolean {
    if (!Array.isArray(properties)) return true; // @IsArray reports this
    const names = properties.map((property: { name?: unknown }) =>
      typeof property.name === 'string'
        ? normalizePropertyName(property.name)
        : property.name,
    );
    return new Set(names).size === names.length;
  }

  defaultMessage(): string {
    return 'property names must be unique within a note';
  }
}

/** Option ids unique within one property. */
@ValidatorConstraint({ name: 'uniqueOptionIds' })
export class UniqueOptionIdsConstraint implements ValidatorConstraintInterface {
  validate(options: unknown): boolean {
    if (!Array.isArray(options)) return true;
    const ids = options.map((option: { id?: unknown }) => option.id);
    return new Set(ids).size === ids.length;
  }

  defaultMessage(): string {
    return 'option ids must be unique within a property';
  }
}

export class SelectOptionDto {
  @IsUUID()
  id!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROPERTY_LIMITS.nameLength)
  name!: string;

  @IsIn(OPTION_COLORS)
  color!: OptionColor;
}

export class NotePropertyDto {
  @IsUUID()
  id!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROPERTY_LIMITS.nameLength)
  name!: string;

  @IsIn(PROPERTY_TYPES)
  type!: PropertyType;

  // No @IsOptional: `undefined` must fail, while `null` is valid for some types.
  @Validate(PropertyValueConstraint)
  value!: PropertyValue;

  // Required for select/multiSelect and forbidden otherwise —
  // PropertyValueConstraint enforces that, since it sees `type`.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PROPERTY_LIMITS.optionsPerProperty)
  @Validate(UniqueOptionIdsConstraint)
  @ValidateNested({ each: true })
  @Type(() => SelectOptionDto)
  options?: SelectOptionDto[];
}
