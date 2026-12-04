import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { Prisma } from '../prisma/prisma.service';
import { SearchNoteResult } from '@/types';
import { toPropertiesJson } from './utils/properties-json';

@Injectable()
export class NotesService {
  constructor(private prisma: Prisma) {}

  async create(userId: number, createNoteDto: CreateNoteDto) {
    const { properties, ...fields } = createNoteDto;
    const note = await this.prisma.note.create({
      data: {
        ...fields,
        // Absent → the column default ("[]").
        ...(properties ? { properties: toPropertiesJson(properties) } : {}),
        userId,
      },
    });

    if (!note) {
      throw new InternalServerErrorException();
    }

    return note;
  }

  async findAll(userId: number) {
    const notes = await this.prisma.note.findMany({
      where: {
        userId,
      },
      orderBy: { updatedAt: 'desc' },
    });
    return notes;
  }

  async findOne(userId: number, id: string) {
    const note = await this.prisma.note.findUnique({
      where: {
        id,
        userId,
      },
    });

    if (!note) {
      throw new NotFoundException(`Note with ${id} not found`);
    }

    return note;
  }

  // A missing or other user's note makes Prisma throw P2025, which
  // PrismaExceptionFilter turns into a 404.
  async update(userId: number, id: string, updateNoteDto: UpdateNoteDto) {
    // The route param identifies the note; a body `id` must never rewrite it.
    const { id: _bodyId, properties, ...fields } = updateNoteDto;
    const updated = await this.prisma.note.update({
      where: {
        id,
        userId,
      },
      data: {
        ...fields,
        ...(properties ? { properties: toPropertiesJson(properties) } : {}),
        version: { increment: 1 },
      },
    });

    return updated;
  }

  async remove(userId: number, id: string) {
    const deleted = await this.prisma.note.update({
      where: {
        id,
        userId,
      },
      data: {
        isDeleted: true,
        deletedAt: new Date().toISOString(),
      },
    });

    return deleted;
  }

  async searchNotes(
    userId: number,
    stringQuery: string,
  ): Promise<SearchNoteResult[]> {
    if (!stringQuery.trim()) {
      const result = await this.prisma.note.findMany({
        select: {
          id: true,
          title: true,
          updatedAt: true,
          searchContent: true,
        },
        where: {
          userId,
          isDeleted: false,
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: 5,
      });
      return result;
    }
    const result = await this.prisma.$queryRaw<SearchNoteResult[]>`
      SELECT id, title, "updatedAt",
      ts_headline(
        'simple',
        "searchContent",
        websearch_to_tsquery('simple', '"'  || ${stringQuery} || '"'),
        'StartSel=<mark>, StopSel=</mark>, MaxWords=30, FragmentDelimiter="..." '
      ) as "searchContent"
      FROM "Note"
      WHERE "userId" = ${userId}
        AND "isDeleted" = false
        AND to_tsvector(
          'english',
          coalesce("title", '') || ' ' || coalesce("searchContent", '')
          ) @@ websearch_to_tsquery('english', '"' ||  ${stringQuery} || '"')
        ORDER BY ts_rank(
          to_tsvector(
          'english',
          coalesce("title", '') || ' ' || coalesce("searchContent", '')),
          websearch_to_tsquery('english', '"' || ${stringQuery} || '"')
          )
        DESC
        LIMIT 20;
      `;
    return result;
  }
}
