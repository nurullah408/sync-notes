import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../prisma/prisma.service';
import { ChangeRecordDto } from './dto/sync-changes.dto';
import { SyncService } from './sync.service';

const USER_ID = 1;

/** A Prisma double; sync runs its writes in a fake interactive transaction. */
function makePrisma() {
  const note = {
    create: jest.fn().mockResolvedValue({}),
    update: jest.fn().mockResolvedValue({}),
    findUnique: jest.fn(),
    findMany: jest.fn().mockResolvedValue([]),
  };
  const folder = {
    create: jest.fn().mockResolvedValue({}),
    update: jest.fn().mockResolvedValue({}),
    findUnique: jest.fn(),
    findMany: jest.fn().mockResolvedValue([]),
  };
  return {
    note,
    folder,
    $transaction: jest.fn((run: (tx: unknown) => Promise<unknown>) =>
      run({ note, folder }),
    ),
  };
}

function notePayload(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: 'Title',
    content: '{"root":{}}',
    searchContent: '',
    folderId: null,
    updatedAt: new Date().toISOString(),
    isDeleted: false,
    ...overrides,
  };
}

function change(
  id: number,
  changeOperation: ChangeRecordDto['changeOperation'],
  entityId: string,
  payload: unknown,
): ChangeRecordDto {
  return {
    id,
    changeOperation,
    changeEntityType: 'note',
    entityId,
    payload: JSON.stringify(payload),
    timestamp: new Date().toISOString(),
  };
}

describe('SyncService.processSyncChanges', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: SyncService;

  beforeEach(async () => {
    prisma = makePrisma();
    const moduleRef = await Test.createTestingModule({
      providers: [SyncService, { provide: Prisma, useValue: prisma }],
    }).compile();
    service = moduleRef.get(SyncService);
    // Rejected records are logged by design; keep the test output clean.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  describe('upstream: applying change records', () => {
    it("creates a note under the record's entity id and the caller's user", async () => {
      const noteId = randomUUID();
      const result = await service.processSyncChanges(USER_ID, {
        changes: [change(1, 'create', noteId, notePayload(randomUUID()))],
      });

      expect(result.processedChangeIds).toEqual([1]);
      expect(prisma.note.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          id: noteId,
          userId: USER_ID,
        }) as object,
      });
    });

    it("writes nothing to another user's note, but acknowledges the record", async () => {
      // Acknowledged so the client stops resending a record it can never apply.
      const noteId = randomUUID();
      prisma.note.findUnique.mockResolvedValue({ id: noteId, userId: 999 });

      const result = await service.processSyncChanges(USER_ID, {
        changes: [change(1, 'update', noteId, notePayload(noteId))],
      });

      expect(prisma.note.update).not.toHaveBeenCalled();
      expect(result.processedChangeIds).toEqual([1]);
    });

    it('soft-deletes a note at the server time', async () => {
      const noteId = randomUUID();
      prisma.note.findUnique.mockResolvedValue({ id: noteId, userId: USER_ID });

      const result = await service.processSyncChanges(USER_ID, {
        changes: [change(1, 'delete', noteId, {})],
      });

      expect(prisma.note.update).toHaveBeenCalledWith({
        where: { id: noteId },
        data: { isDeleted: true, deletedAt: new Date(result.serverTime) },
      });
    });

    it('skips an invalid record without acknowledging it, and applies the rest', async () => {
      const result = await service.processSyncChanges(USER_ID, {
        changes: [
          change(1, 'create', randomUUID(), notePayload('not-a-uuid')),
          change(2, 'create', randomUUID(), notePayload(randomUUID())),
        ],
      });

      expect(result.processedChangeIds).toEqual([2]);
      expect(prisma.note.create).toHaveBeenCalledTimes(1);
    });
  });

  describe("downstream: returning the server's changes", () => {
    it("returns the user's notes changed since the last sync", async () => {
      const lastSyncedAt = new Date('2026-01-01T00:00:00Z');
      const serverNote = {
        id: randomUUID(),
        title: 'Server title',
        updatedAt: new Date(),
      };
      prisma.note.findMany.mockResolvedValueOnce([serverNote]);

      const result = await service.processSyncChanges(USER_ID, {
        changes: [],
        lastSyncedAt,
      });

      expect(result.notes).toEqual([serverNote]);
      expect(result.hasMore).toBe(false);
      expect(prisma.note.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: USER_ID,
            updatedAt: { gt: lastSyncedAt, lte: new Date(result.serverTime) },
          }) as object,
        }),
      );
    });

    it('pages large results and hands back a cursor to the last note sent', async () => {
      const notes = Array.from({ length: service.PAGE_SIZE + 1 }, () => ({
        id: randomUUID(),
        updatedAt: new Date(),
      }));
      prisma.note.findMany.mockResolvedValueOnce(notes);

      const result = await service.processSyncChanges(USER_ID, { changes: [] });

      expect(result.hasMore).toBe(true);
      expect(result.notes).toHaveLength(service.PAGE_SIZE);
      const cursor = JSON.parse(
        Buffer.from(result.nextCursor ?? '', 'base64').toString('utf-8'),
      ) as { id: string };
      expect(cursor.id).toBe(notes[service.PAGE_SIZE - 1]?.id);
    });
  });

  describe('with Postgres transaction semantics', () => {
    /**
     * Models what a probe against Postgres showed: after a failed statement
     * the transaction is aborted (25P02 for everything after it), and
     * Prisma's $transaction still resolves while COMMIT silently rolls back.
     */
    function postgresLikePrisma(failingNoteId: string) {
      const committed: string[] = [];
      const $transaction = jest.fn(
        async (run: (tx: unknown) => Promise<unknown>) => {
          const pending: string[] = [];
          let aborted = false;
          const note = {
            create: jest.fn(({ data }: { data: { id: string } }) => {
              if (aborted) {
                return Promise.reject(
                  new Error('25P02 transaction is aborted'),
                );
              }
              if (data.id === failingNoteId) {
                aborted = true;
                return Promise.reject(new Error('23505 duplicate key'));
              }
              pending.push(data.id);
              return Promise.resolve(data);
            }),
          };
          const result = await run({ note });
          if (!aborted) committed.push(...pending); // else: silent ROLLBACK
          return result;
        },
      );
      const findMany = jest.fn().mockResolvedValue([]);
      return {
        committed,
        prisma: { $transaction, note: { findMany }, folder: { findMany } },
      };
    }

    it('loses no other record when one fails in the database', async () => {
      const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
      const { committed, prisma: pgPrisma } = postgresLikePrisma(b);
      const moduleRef = await Test.createTestingModule({
        providers: [SyncService, { provide: Prisma, useValue: pgPrisma }],
      }).compile();

      const result = await moduleRef
        .get(SyncService)
        .processSyncChanges(USER_ID, {
          changes: [
            change(1, 'create', a, notePayload(randomUUID())),
            change(2, 'create', b, notePayload(randomUUID())),
            change(3, 'create', c, notePayload(randomUUID())),
          ],
        });

      // Every acknowledged record is stored, and every stored one acknowledged.
      expect(committed).toEqual([a, c]);
      expect(result.processedChangeIds).toEqual([1, 3]);
    });
  });
});
