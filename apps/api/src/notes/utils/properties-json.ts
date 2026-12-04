import { Prisma as PrismaTypes } from '@prisma/client';
import type { NoteProperty } from '@sync-notes/shared';

/**
 * Plain JSON for Prisma's `Json` column. Validated DTOs are class instances;
 * this copies exactly the declared fields so nothing else is ever stored.
 */
export function toPropertiesJson(
  properties: readonly NoteProperty[],
): PrismaTypes.InputJsonArray {
  return properties.map((property) => ({
    id: property.id,
    name: property.name,
    type: property.type,
    value: property.value,
    ...(property.options
      ? {
          options: property.options.map((option) => ({
            id: option.id,
            name: option.name,
            color: option.color,
          })),
        }
      : {}),
  }));
}
