import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  addOption,
  addProperty,
  changePropertyType,
  createProperty,
  defaultValueFor,
  moveProperty,
  nextOptionColor,
  OPTION_COLORS,
  PROPERTY_LIMITS,
  PROPERTY_TYPES,
  propertyValueError,
  removeOption,
  removeProperty,
  renameProperty,
  selectOption,
  setPropertyValue,
  toggleOption,
  uniquePropertyName,
  updateOption,
  type NoteProperty,
  type PropertyType,
  type SelectOption,
} from './note-properties';

const OPT_A: SelectOption = { id: 'opt-a', name: 'A', color: 'default' };
const OPT_B: SelectOption = { id: 'opt-b', name: 'B', color: 'chart-1' };

function prop(
  type: PropertyType,
  value: NoteProperty['value'],
  options?: SelectOption[],
): NoteProperty {
  const p: NoteProperty = { id: `p-${type}`, name: type, type, value };
  if (options) p.options = options;
  return p;
}

/** Freezes recursively, so any helper that mutates its input throws. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function expectAllValid(properties: readonly NoteProperty[]) {
  for (const p of properties) {
    expect(propertyValueError(p), JSON.stringify(p)).toBeNull();
  }
}

describe('propertyValueError', () => {
  const opts = [OPT_A, OPT_B];
  const long = 'x'.repeat(PROPERTY_LIMITS.textValueLength);

  // [type, value, options?] — each must be accepted.
  const valid: [PropertyType, unknown, SelectOption[]?][] = [
    ['text', ''],
    ['text', 'hello'],
    ['text', long],
    ['number', null],
    ['number', 0],
    ['number', -1.5],
    ['select', null, opts],
    ['select', 'opt-a', opts],
    ['multiSelect', [], opts],
    ['multiSelect', ['opt-a', 'opt-b'], opts],
    ['checkbox', true],
    ['checkbox', false],
    ['url', ''],
    ['url', 'https://example.com/a?b=c'],
    ['email', ''],
    ['email', 'you@example.com'],
    ['createdTime', null],
  ];

  // [type, value, options?, why] — each must be rejected.
  const invalid: [PropertyType, unknown, SelectOption[] | undefined, string][] =
    [
      ['text', long + 'x', undefined, 'over the length limit'],
      ['text', 5, undefined, 'not a string'],
      ['text', null, undefined, 'null'],
      ['text', undefined, undefined, 'missing value'],
      ['number', Number.NaN, undefined, 'NaN'],
      ['number', Number.POSITIVE_INFINITY, undefined, 'Infinity'],
      ['number', '5', undefined, 'numeric string'],
      ['select', 'opt-x', opts, 'unknown option id'],
      ['select', 1, opts, 'not a string'],
      ['select', null, undefined, 'options missing'],
      ['multiSelect', ['opt-a', 'opt-a'], opts, 'repeated id'],
      ['multiSelect', ['opt-x'], opts, 'unknown option id'],
      ['multiSelect', 'opt-a', opts, 'not an array'],
      ['checkbox', 'true', undefined, 'string, not boolean'],
      ['checkbox', null, undefined, 'null'],
      ['url', 'example.com', undefined, 'no protocol'],
      ['url', 'javascript:alert(1)', undefined, 'javascript: scheme'],
      // Current rule: isURL requires a TLD, so local dev URLs are rejected.
      ['url', 'http://localhost:3000', undefined, 'no TLD'],
      ['email', 'not-an-email', undefined, 'not an email'],
      ['createdTime', '2026-01-01', undefined, 'stored value'],
      ['text', '', [], 'options on a non-select type'],
    ];

  it.each(valid)('accepts %s = %j', (type, value, options) => {
    expect(propertyValueError({ type, value, options })).toBeNull();
  });

  it.each(invalid)('rejects %s = %j (%s)', (type, value, options, _why) => {
    expect(propertyValueError({ type, value, options })).toEqual(
      expect.any(String),
    );
  });

  it('leaves an unknown type to the caller', () => {
    expect(propertyValueError({ type: 'date', value: 'x' })).toBeNull();
  });
});

describe('creating properties', () => {
  it.each(PROPERTY_TYPES)('a new %s property is valid as created', (type) => {
    const p = createProperty('id', 'Name', type);
    expect(p.value).toEqual(defaultValueFor(type));
    expect(propertyValueError(p)).toBeNull();
    expect('options' in p).toBe(type === 'select' || type === 'multiSelect');
  });

  it('uniquePropertyName numbers taken names, ignoring case and spaces', () => {
    const ps = [prop('text', ''), { ...prop('text', ''), name: ' TEXT 2 ' }];
    expect(uniquePropertyName([], 'Text')).toBe('Text');
    expect(uniquePropertyName(ps, 'Text')).toBe('Text 3');
  });

  it('nextOptionColor cycles through every color', () => {
    const seen = OPTION_COLORS.map((_, i) =>
      nextOptionColor(Array.from({ length: i }, () => OPT_A)),
    );
    expect(seen).toEqual([...OPTION_COLORS]);
    expect(
      nextOptionColor(Array.from({ length: OPTION_COLORS.length }, () => OPT_A)),
    ).toBe(OPTION_COLORS[0]);
  });
});

describe('editing helpers', () => {
  const select = prop('select', 'opt-a', [OPT_A, OPT_B]);
  const multi = prop('multiSelect', ['opt-a', 'opt-b'], [OPT_A, OPT_B]);
  const text = prop('text', 'hi');
  const base = deepFreeze([select, multi, text]);

  it('leave the array unchanged for an unknown property id', () => {
    expect(renameProperty(base, 'nope', 'x')).toEqual(base);
    expect(setPropertyValue(base, 'nope', 'x')).toEqual(base);
    expect(changePropertyType(base, 'nope', 'checkbox')).toEqual(base);
    expect(removeOption(base, 'nope', 'opt-a')).toEqual(base);
    expect(moveProperty(base, 'nope', 1)).toEqual(base);
  });

  it('changePropertyType select → multiSelect keeps options and wraps the value', () => {
    const [p] = changePropertyType(base, select.id, 'multiSelect');
    expect(p).toMatchObject({ value: ['opt-a'], options: [OPT_A, OPT_B] });
  });

  it('changePropertyType multiSelect → select keeps the first id', () => {
    const [, p] = changePropertyType(base, multi.id, 'select');
    expect(p).toMatchObject({ value: 'opt-a', options: [OPT_A, OPT_B] });
  });

  it('changePropertyType to a non-select type drops options and resets the value', () => {
    const [p] = changePropertyType(base, select.id, 'number');
    expect(p).toEqual({ id: select.id, name: select.name, type: 'number', value: null });
  });

  it('removeOption clears a select value and filters a multiSelect value', () => {
    const afterSelect = removeOption(base, select.id, 'opt-a');
    expect(afterSelect[0]).toMatchObject({ value: null, options: [OPT_B] });
    const afterMulti = removeOption(base, multi.id, 'opt-a');
    expect(afterMulti[1]).toMatchObject({ value: ['opt-b'], options: [OPT_B] });
  });

  it('selectOption is idempotent; toggleOption flips', () => {
    const once = selectOption(base, multi.id, 'opt-a');
    expect(once[1]?.value).toEqual(['opt-a', 'opt-b']);
    expect(toggleOption(base, multi.id, 'opt-a')[1]?.value).toEqual(['opt-b']);
    expect(toggleOption(base, select.id, 'opt-a')[0]?.value).toBeNull();
    expect(toggleOption(base, select.id, 'opt-b')[0]?.value).toBe('opt-b');
  });

  it('updateOption patches only the named option', () => {
    const [p] = updateOption(base, select.id, 'opt-b', { color: 'chart-3' });
    expect(p?.options).toEqual([OPT_A, { ...OPT_B, color: 'chart-3' }]);
  });

  it('moveProperty moves and clamps to the ends', () => {
    const ids = (ps: NoteProperty[]) => ps.map((p) => p.id);
    expect(ids(moveProperty(base, select.id, 1))).toEqual([multi.id, select.id, text.id]);
    expect(ids(moveProperty(base, select.id, -5))).toEqual(ids([...base]));
    expect(ids(moveProperty(base, select.id, 99))).toEqual([multi.id, text.id, select.id]);
  });

  it('never mutate their input (base is deep-frozen)', () => {
    expect(() => {
      renameProperty(base, select.id, 'x');
      changePropertyType(base, multi.id, 'text');
      addOption(base, select.id, { id: 'c', name: 'C', color: 'chart-2' });
      removeOption(base, multi.id, 'opt-b');
      removeProperty(base, text.id);
    }).not.toThrow();
  });
});

describe('invariant: any sequence of edits keeps every property valid', () => {
  // Every UI action except free-form setPropertyValue (the UI validates those
  // values before calling it, and propertyValueError covers that path).
  type Op =
    | { kind: 'add'; type: PropertyType }
    | { kind: 'remove'; at: number }
    | { kind: 'changeType'; at: number; type: PropertyType }
    | { kind: 'addOption'; at: number }
    | { kind: 'removeOption'; at: number; opt: number }
    | { kind: 'select'; at: number; opt: number }
    | { kind: 'toggle'; at: number; opt: number }
    | { kind: 'move'; at: number; by: number };

  const type = fc.constantFrom(...PROPERTY_TYPES);
  const at = fc.nat(20);
  const op: fc.Arbitrary<Op> = fc.oneof(
    fc.record({ kind: fc.constant('add' as const), type }),
    fc.record({ kind: fc.constant('remove' as const), at }),
    fc.record({ kind: fc.constant('changeType' as const), at, type }),
    fc.record({ kind: fc.constant('addOption' as const), at }),
    fc.record({ kind: fc.constant('removeOption' as const), at, opt: at }),
    fc.record({ kind: fc.constant('select' as const), at, opt: at }),
    fc.record({ kind: fc.constant('toggle' as const), at, opt: at }),
    fc.record({ kind: fc.constant('move' as const), at, by: fc.integer({ min: -3, max: 3 }) }),
  );

  it('holds for random edit sequences', () => {
    fc.assert(
      fc.property(fc.array(op, { maxLength: 40 }), (ops) => {
        let ps: NoteProperty[] = deepFreeze([]);
        let n = 0;
        for (const o of ops) {
          const target = ps.length ? ps[o.kind === 'add' ? 0 : (o as { at: number }).at % ps.length] : undefined;
          const optionId = (i: number) => {
            const options = target?.options ?? [];
            return options.length ? options[i % options.length]?.id : undefined;
          };
          switch (o.kind) {
            case 'add':
              ps = addProperty(ps, createProperty(`p${n++}`, uniquePropertyName(ps, o.type), o.type));
              break;
            case 'remove':
              if (target) ps = removeProperty(ps, target.id);
              break;
            case 'changeType':
              if (target) ps = changePropertyType(ps, target.id, o.type);
              break;
            case 'addOption':
              if (target?.options) {
                ps = addOption(ps, target.id, { id: `o${n++}`, name: 'Opt', color: nextOptionColor(target.options) });
              }
              break;
            case 'removeOption': {
              const id = optionId(o.opt);
              if (target && id) ps = removeOption(ps, target.id, id);
              break;
            }
            case 'select':
            case 'toggle': {
              const id = optionId(o.opt);
              if (target && id) {
                ps = (o.kind === 'select' ? selectOption : toggleOption)(ps, target.id, id);
              }
              break;
            }
            case 'move':
              if (target) ps = moveProperty(ps, target.id, o.by);
              break;
          }
          ps = deepFreeze(ps);
          expectAllValid(ps);
        }
      }),
      { numRuns: 300 },
    );
  });
});
