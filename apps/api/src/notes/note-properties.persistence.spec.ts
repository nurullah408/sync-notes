import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../prisma/prisma.service';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NotesService } from './notes.service';
import { SyncService } from './sync.service';

const USER_ID = 7;
const NOTE_ID = randomUUID();
const OPTION = { id: randomUUID(), name: 'Doing', color: 'chart-2' };
const PROPERTY = {
  id: randomUUID(),
  name: 'Status',
  type: 'select',
  value: OPTION.id,
  options: [OPTION],
};

/** A Prisma double: `note.update` records its args; sync runs in a fake transaction. */
function makePrisma() {
  const note = {
    update: jest.fn().mockResolvedValue({ id: NOTE_ID }),
    findUnique: jest.fn().mockResolvedValue({ id: NOTE_ID, userId: USER_ID }),
    findMany: jest.fn().mockResolvedValue([]),
  };
  const folder = { findMany: jest.fn().mockResolvedValue([]) };
  const prisma = {
    note,
    folder,
    $transaction: jest.fn((run: (tx: unknown) => Promise<unknown>) =>
      run({ note, folder }),
    ),
  };
  return prisma;
}

type PrismaDouble = ReturnType<typeof makePrisma>;

/** The `data` of the only note.update call. */
function writtenData(prisma: PrismaDouble): Record<string, unknown> {
  expect(prisma.note.update).toHaveBeenCalledTimes(1);
  const [args] = prisma.note.update.mock.calls[0] as [
    { data: Record<string, unknown> },
  ];
  return args.data;
}

async function moduleWith<T>(
  service: new (...args: never[]) => T,
  prisma: PrismaDouble,
) {
  const moduleRef = await Test.createTestingModule({
    providers: [service, { provide: Prisma, useValue: prisma }],
  }).compile();
  return moduleRef.get(service);
}

describe('NotesService.update with properties', () => {
  let prisma: PrismaDouble;
  let service: NotesService;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await moduleWith(NotesService, prisma);
  });

  it('targets the route id and never writes a body id', async () => {
    const dto = plainToInstance(UpdateNoteDto, {
      id: randomUUID(),
      properties: [PROPERTY],
    });
    await service.update(USER_ID, NOTE_ID, dto);

    const [args] = prisma.note.update.mock.calls[0] as [{ where: unknown }];
    expect(args.where).toEqual({ id: NOTE_ID, userId: USER_ID });
    expect(writtenData(prisma)).not.toHaveProperty('id');
  });

  it('stores properties as plain JSON with only the declared fields', async () => {
    const dto = plainToInstance(UpdateNoteDto, {
      properties: [
        { ...PROPERTY, extra: 1, options: [{ ...OPTION, extra: 2 }] },
      ],
    });
    await service.update(USER_ID, NOTE_ID, dto);

    const stored = writtenData(prisma).properties as object[];
    expect(stored).toEqual([PROPERTY]);
    expect(Object.getPrototypeOf(stored[0])).toBe(Object.prototype);
  });

  it('leaves stored properties alone when a PATCH omits them', async () => {
    await service.update(
      USER_ID,
      NOTE_ID,
      plainToInstance(UpdateNoteDto, { title: 'New' }),
    );
    expect(writtenData(prisma)).not.toHaveProperty('properties');
  });
});

describe('SyncService.processSyncChanges with note properties', () => {
  let prisma: PrismaDouble;
  let service: SyncService;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await moduleWith(SyncService, prisma);
    // Rejected records are logged by design; keep the test output clean.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  const sync = (payload: Record<string, unknown>) =>
    service.processSyncChanges(USER_ID, {
      changes: [
        {
          id: 1,
          changeOperation: 'update',
          changeEntityType: 'note',
          entityId: NOTE_ID,
          payload: JSON.stringify(payload),
          timestamp: new Date().toISOString(),
        },
      ],
    });

  it('applies a valid update and stores the properties as plain JSON', async () => {
    const result = await sync({
      id: randomUUID(),
      content: '{}',
      properties: [PROPERTY],
    });

    expect(result.processedChangeIds).toEqual([1]);
    const [args] = prisma.note.update.mock.calls[0] as [{ where: unknown }];
    expect(args.where).toEqual({ id: NOTE_ID });
    const data = writtenData(prisma);
    expect(data).not.toHaveProperty('id');
    expect(data.properties).toEqual([PROPERTY]);
  });

  it.each([
    ['a value that does not match its type', { ...PROPERTY, type: 'number' }],
    [
      'a select value that names no option',
      { ...PROPERTY, value: randomUUID() },
    ],
    ['a non-UUID property id', { ...PROPERTY, id: 'p1' }],
  ])(
    'rejects a payload with %s and writes nothing',
    async (_case, property) => {
      const result = await sync({ content: '{}', properties: [property] });

      expect(result.processedChangeIds).toEqual([]);
      expect(prisma.note.update).not.toHaveBeenCalled();
    },
  );

  it('does not touch a note owned by another user', async () => {
    prisma.note.findUnique.mockResolvedValue({
      id: NOTE_ID,
      userId: USER_ID + 1,
    });
    await sync({ content: '{}', properties: [PROPERTY] });
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('applies a properties-only update and leaves the other fields alone', async () => {
    // Update records are partial, like PATCH: a properties edit needs no content.
    const result = await sync({ properties: [PROPERTY] });

    expect(result.processedChangeIds).toEqual([1]);
    const data = writtenData(prisma);
    expect(data.properties).toEqual([PROPERTY]);
    expect(data).not.toHaveProperty('content');
    expect(data).not.toHaveProperty('title');
  });

  it('still rejects an update that sends empty content', async () => {
    // Partial, not lax: a field that is sent must still be valid.
    const result = await sync({ content: '', properties: [PROPERTY] });

    expect(result.processedChangeIds).toEqual([]);
    expect(prisma.note.update).not.toHaveBeenCalled();
  });
});
