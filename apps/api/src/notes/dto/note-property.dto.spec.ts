import {
  ArgumentMetadata,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PROPERTY_LIMITS } from '@sync-notes/shared';
import { UpdateNoteDto } from './update-note.dto';

// The same options as main.ts, so these tests see what an HTTP request sees.
const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});
const body: ArgumentMetadata = { type: 'body', metatype: UpdateNoteDto };

const validate = (payload: unknown) =>
  pipe.transform(payload, body) as Promise<UpdateNoteDto>;

/** The validation messages for a rejected payload (empty if accepted). */
async function errorsFor(payload: unknown): Promise<string[]> {
  try {
    await validate(payload);
    return [];
  } catch (error) {
    if (!(error instanceof BadRequestException)) throw error;
    const { message } = error.getResponse() as { message: string[] };
    return message;
  }
}

const optA = { id: randomUUID(), name: 'A', color: 'default' };
const optB = { id: randomUUID(), name: 'B', color: 'chart-1' };

function prop(overrides: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    name: 'Status',
    type: 'text',
    value: '',
    ...overrides,
  };
}

describe('UpdateNoteDto properties (through ValidationPipe)', () => {
  it('accepts a PATCH of properties alone (UpdateNoteDto is truly partial)', async () => {
    expect(await errorsFor({ properties: [prop()] })).toEqual([]);
  });

  it('accepts one property of every type', async () => {
    const properties = [
      prop({ name: 'Text', type: 'text', value: 'hi' }),
      prop({ name: 'Number', type: 'number', value: 4.5 }),
      prop({
        name: 'Select',
        type: 'select',
        value: optA.id,
        options: [optA, optB],
      }),
      prop({
        name: 'Multi',
        type: 'multiSelect',
        value: [optA.id, optB.id],
        options: [optA, optB],
      }),
      prop({ name: 'Done', type: 'checkbox', value: true }),
      prop({ name: 'Link', type: 'url', value: 'https://example.com' }),
      prop({ name: 'Mail', type: 'email', value: 'you@example.com' }),
      prop({ name: 'Created', type: 'createdTime', value: null }),
    ];
    expect(await errorsFor({ properties })).toEqual([]);
  });

  it.each([
    [
      'a value that does not match its type',
      [prop({ type: 'number', value: 'five' })],
    ],
    ['a missing value', [{ id: randomUUID(), name: 'X', type: 'text' }]],
    ['an unknown type', [prop({ type: 'date', value: '2026-01-01' })]],
    ['a non-UUID property id', [prop({ id: 'p1' })]],
    ['a blank name (trimmed)', [prop({ name: '   ' })]],
    [
      'a name over the limit',
      [prop({ name: 'x'.repeat(PROPERTY_LIMITS.nameLength + 1) })],
    ],
    [
      'names that differ only by case and spaces',
      [prop({ name: 'Status' }), prop({ name: ' status ' })],
    ],
    ['a select without options', [prop({ type: 'select', value: null })]],
    ['options on a text property', [prop({ options: [optA] })]],
    [
      'an option with a non-UUID id',
      [prop({ type: 'select', value: null, options: [{ ...optA, id: 'o1' }] })],
    ],
    [
      'an option color outside the palette',
      [
        prop({
          type: 'select',
          value: null,
          options: [{ ...optA, color: 'red' }],
        }),
      ],
    ],
    [
      'repeated option ids',
      [
        prop({
          type: 'select',
          value: null,
          options: [optA, { ...optB, id: optA.id }],
        }),
      ],
    ],
    [
      'a select value that names no option',
      [prop({ type: 'select', value: randomUUID(), options: [optA] })],
    ],
    [
      'too many properties',
      Array.from({ length: PROPERTY_LIMITS.propertiesPerNote + 1 }, (_, i) =>
        prop({ name: `P${i}` }),
      ),
    ],
    ['properties that is not an array', { 0: prop() }],
  ])('rejects %s', async (_case, properties) => {
    expect(await errorsFor({ properties })).not.toEqual([]);
  });

  it('does not coerce a "false" string into a checkbox value', async () => {
    // enableImplicitConversion must not turn this into Boolean('false') === true.
    expect(
      await errorsFor({
        properties: [prop({ type: 'checkbox', value: 'false' })],
      }),
    ).not.toEqual([]);
  });

  it('trims names and strips undeclared fields at every level', async () => {
    const dto = await validate({
      properties: [
        {
          ...prop({ name: '  Status  ', type: 'select', value: optA.id }),
          options: [{ ...optA, name: ' A ', extra: 'option junk' }],
          extra: 'property junk',
        },
      ],
    });
    const [property] = dto.properties ?? [];
    expect(property).toMatchObject({
      name: 'Status',
      options: [{ name: 'A' }],
    });
    expect(property).not.toHaveProperty('extra');
    expect(property?.options?.[0]).not.toHaveProperty('extra');
  });
});
