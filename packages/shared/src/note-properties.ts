// Note properties: the one definition of the shape, the value rules and the
// pure edit operations. apps/api validates with `propertyValueError`; apps/web
// validates and edits with the same functions, so the two cannot drift.
// Plan: apps/web/docs/TODO-note-properties.md

import isEmail from 'validator/lib/isEmail';
import isURL from 'validator/lib/isURL';

export const PROPERTY_TYPES = [
  'text',
  'number',
  'select',
  'multiSelect',
  'checkbox',
  'url',
  'email',
  'createdTime',
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

// Token keys, never raw colors: the web maps each to a static class string.
export const OPTION_COLORS = [
  'default',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
] as const;
export type OptionColor = (typeof OPTION_COLORS)[number];

export const PROPERTY_LIMITS = {
  propertiesPerNote: 50,
  optionsPerProperty: 100,
  nameLength: 100,
  textValueLength: 2000,
} as const;

export type PropertyValue = string | number | boolean | string[] | null;

export type SelectOption = { id: string; name: string; color: OptionColor };

export type NoteProperty = {
  id: string;
  name: string;
  type: PropertyType;
  value: PropertyValue;
  /** select / multiSelect only; absent for every other type. */
  options?: SelectOption[];
};

export function isPropertyType(value: unknown): value is PropertyType {
  return (PROPERTY_TYPES as readonly unknown[]).includes(value);
}

export function hasOptions(type: PropertyType): boolean {
  return type === 'select' || type === 'multiSelect';
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function isShortString(value: unknown): value is string {
  return (
    typeof value === 'string' && value.length <= PROPERTY_LIMITS.textValueLength
  );
}

/**
 * Why `property.value` (and `options`) is invalid for `property.type`, or null
 * when it is valid. Empty values ("" / null / []) are valid for every type, so a
 * freshly added property always passes. An unknown `type` returns null: the
 * caller validates `type` itself.
 */
export function propertyValueError(property: {
  type: unknown;
  value: unknown;
  options?: unknown;
}): string | null {
  const { type, value, options } = property;
  if (!isPropertyType(type)) return null;

  if (hasOptions(type) && !Array.isArray(options)) {
    return `options must be an array for a ${type} property`;
  }
  if (!hasOptions(type) && options !== undefined) {
    return 'options are only allowed on select and multiSelect properties';
  }
  const optionIds = new Set<unknown>(
    Array.isArray(options)
      ? options.map((option: { id?: unknown } | null) => option?.id)
      : [],
  );

  switch (type) {
    case 'text':
      return isShortString(value)
        ? null
        : `value must be a string of at most ${PROPERTY_LIMITS.textValueLength} characters`;
    case 'number':
      return value === null ||
        (typeof value === 'number' && Number.isFinite(value))
        ? null
        : 'value must be a finite number or null';
    case 'select':
      if (value === null) return null;
      return typeof value === 'string' && optionIds.has(value)
        ? null
        : 'value must be null or the id of one of the options';
    case 'multiSelect':
      if (
        !Array.isArray(value) ||
        !value.every((id) => typeof id === 'string' && optionIds.has(id))
      ) {
        return 'value must be an array of option ids';
      }
      return new Set(value).size === value.length
        ? null
        : 'value must not repeat an option id';
    case 'checkbox':
      return typeof value === 'boolean' ? null : 'value must be a boolean';
    case 'url':
      return isShortString(value) &&
        (value === '' || isURL(value, { require_protocol: true }))
        ? null
        : 'value must be empty or a URL including its protocol';
    case 'email':
      return isShortString(value) && (value === '' || isEmail(value))
        ? null
        : 'value must be empty or an email address';
    case 'createdTime':
      return value === null
        ? null
        : 'value must be null (createdTime is derived from createdAt)';
  }
}

/** Names unique per note: trimmed, case-insensitive. */
export function normalizePropertyName(name: string): string {
  return name.trim().toLowerCase();
}

// ---------------------------------------------------------------------------
// Creating
// ---------------------------------------------------------------------------

export function defaultValueFor(type: PropertyType): PropertyValue {
  switch (type) {
    case 'text':
    case 'url':
    case 'email':
      return '';
    case 'number':
    case 'select':
    case 'createdTime':
      return null;
    case 'multiSelect':
      return [];
    case 'checkbox':
      return false;
  }
}

/** `base`, or `base 2`, `base 3`, … — whichever is not taken yet. */
export function uniquePropertyName(
  properties: readonly NoteProperty[],
  base: string,
): string {
  const taken = new Set(properties.map((p) => normalizePropertyName(p.name)));
  if (!taken.has(normalizePropertyName(base))) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base} ${n}`;
    if (!taken.has(normalizePropertyName(candidate))) return candidate;
  }
}

/** A new property holding its type's default (ids come from the caller). */
export function createProperty(
  id: string,
  name: string,
  type: PropertyType,
): NoteProperty {
  const property: NoteProperty = {
    id,
    name,
    type,
    value: defaultValueFor(type),
  };
  if (hasOptions(type)) property.options = [];
  return property;
}

// ---------------------------------------------------------------------------
// Editing — every function returns a new array and never mutates its input.
// An unknown id leaves the array unchanged.
// ---------------------------------------------------------------------------

function updateProperty(
  properties: readonly NoteProperty[],
  propertyId: string,
  update: (property: NoteProperty) => NoteProperty,
): NoteProperty[] {
  return properties.map((p) => (p.id === propertyId ? update(p) : p));
}

function withoutOptions(property: NoteProperty): NoteProperty {
  return {
    id: property.id,
    name: property.name,
    type: property.type,
    value: property.value,
  };
}

export function addProperty(
  properties: readonly NoteProperty[],
  property: NoteProperty,
): NoteProperty[] {
  return [...properties, property];
}

export function removeProperty(
  properties: readonly NoteProperty[],
  propertyId: string,
): NoteProperty[] {
  return properties.filter((p) => p.id !== propertyId);
}

export function renameProperty(
  properties: readonly NoteProperty[],
  propertyId: string,
  name: string,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => ({ ...p, name }));
}

export function setPropertyValue(
  properties: readonly NoteProperty[],
  propertyId: string,
  value: PropertyValue,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => ({ ...p, value }));
}

/** Moves a property by `offset` places (-1 = up, 1 = down), clamped to the ends. */
export function moveProperty(
  properties: readonly NoteProperty[],
  propertyId: string,
  offset: number,
): NoteProperty[] {
  const from = properties.findIndex((p) => p.id === propertyId);
  const moved = properties[from];
  if (!moved) return [...properties];
  const to = Math.min(Math.max(from + offset, 0), properties.length - 1);
  const next = properties.filter((p) => p.id !== propertyId);
  next.splice(to, 0, moved);
  return next;
}

/**
 * Resets the value to the new type's default. Options survive a switch between
 * select and multiSelect (a select value becomes `[id]`; a multiSelect value
 * keeps its first id), and are dropped for every other type.
 */
export function changePropertyType(
  properties: readonly NoteProperty[],
  propertyId: string,
  type: PropertyType,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => {
    if (p.type === type) return p;
    if (p.type === 'select' && type === 'multiSelect') {
      return {
        ...p,
        type,
        value: typeof p.value === 'string' ? [p.value] : [],
      };
    }
    if (p.type === 'multiSelect' && type === 'select') {
      const first = Array.isArray(p.value) ? p.value[0] : undefined;
      return { ...p, type, value: first ?? null };
    }
    const changed: NoteProperty = {
      ...withoutOptions(p),
      type,
      value: defaultValueFor(type),
    };
    if (hasOptions(type)) changed.options = [];
    return changed;
  });
}

export function addOption(
  properties: readonly NoteProperty[],
  propertyId: string,
  option: SelectOption,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) =>
    p.options ? { ...p, options: [...p.options, option] } : p,
  );
}

export function updateOption(
  properties: readonly NoteProperty[],
  propertyId: string,
  optionId: string,
  patch: Partial<Pick<SelectOption, 'name' | 'color'>>,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) =>
    p.options
      ? {
          ...p,
          options: p.options.map((o) =>
            o.id === optionId ? { ...o, ...patch } : o,
          ),
        }
      : p,
  );
}

/** Removes the option and clears its id from the value. */
export function removeOption(
  properties: readonly NoteProperty[],
  propertyId: string,
  optionId: string,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => {
    if (!p.options) return p;
    const options = p.options.filter((o) => o.id !== optionId);
    if (p.type === 'select') {
      return { ...p, options, value: p.value === optionId ? null : p.value };
    }
    return {
      ...p,
      options,
      value: Array.isArray(p.value)
        ? p.value.filter((id) => id !== optionId)
        : p.value,
    };
  });
}

/**
 * Selects an option: select → it becomes the value; multiSelect → it is added
 * if missing. Idempotent, so creating-or-picking an existing option is safe.
 */
export function selectOption(
  properties: readonly NoteProperty[],
  propertyId: string,
  optionId: string,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => {
    if (p.type === 'select') return { ...p, value: optionId };
    if (p.type !== 'multiSelect') return p;
    const ids = Array.isArray(p.value) ? p.value : [];
    return ids.includes(optionId) ? p : { ...p, value: [...ids, optionId] };
  });
}

/** Clicking an option: select ↔ clear (select), add ↔ remove (multiSelect). */
export function toggleOption(
  properties: readonly NoteProperty[],
  propertyId: string,
  optionId: string,
): NoteProperty[] {
  return updateProperty(properties, propertyId, (p) => {
    if (p.type === 'select') {
      return { ...p, value: p.value === optionId ? null : optionId };
    }
    if (p.type !== 'multiSelect') return p;
    const ids = Array.isArray(p.value) ? p.value : [];
    return {
      ...p,
      value: ids.includes(optionId)
        ? ids.filter((id) => id !== optionId)
        : [...ids, optionId],
    };
  });
}

/** Colors cycle through OPTION_COLORS in creation order. */
export function nextOptionColor(
  options: readonly SelectOption[],
): OptionColor {
  return OPTION_COLORS[options.length % OPTION_COLORS.length] ?? 'default';
}
