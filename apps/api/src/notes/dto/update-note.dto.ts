import { PartialType } from '@nestjs/mapped-types';
import { BaseNoteDto } from './base-note.dto';

// Genuinely partial: the client PATCHes title, content and properties
// separately. The note is identified by the route/change record, never by a
// body `id` — services drop it before writing.
export class UpdateNoteDto extends PartialType(BaseNoteDto) {}
