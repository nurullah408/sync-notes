import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { MailService } from '../mail/mail.service';
import { Prisma } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

const row = {
  id: 1,
  email: 'a@b.co',
  name: 'A',
  password_hash: 'secret',
};
const prisma = {
  user: {
    findUnique: jest.fn(),
    update: jest.fn().mockResolvedValue(row),
    delete: jest.fn().mockResolvedValue(row),
  },
};

describe('UsersService', () => {
  let service: UsersService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: Prisma, useValue: prisma },
        {
          provide: MailService,
          useValue: { sendPasswordResetEmail: jest.fn() },
        },
        { provide: ConfigService, useValue: { get: () => 'http://web' } },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  it('should_answer_forgot_password_the_same_for_known_and_unknown_emails', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(row);
    const known = await service.forgotPassword('a@b.co');
    prisma.user.findUnique.mockResolvedValueOnce(null);

    expect(await service.forgotPassword('x@b.co')).toEqual(known);
  });

  it('should_select_only_public_fields_on_update', async () => {
    await service.update(1, { name: 'A' });

    expect(prisma.user.update).toHaveBeenLastCalledWith({
      data: { name: 'A' },
      where: { id: 1 },
      select: { id: true, email: true, name: true },
    });
  });

  it('should_return_no_user_row_after_deleting_the_account', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(row);

    expect(await service.remove(1)).not.toHaveProperty('password_hash');
  });

  it('should_only_let_the_name_be_updated', async () => {
    const body: unknown = await new ValidationPipe({
      whitelist: true,
    }).transform(
      { name: 'B', email: 'other@b.co', password: 'long-enough-1' },
      { type: 'body', metatype: UpdateUserDto },
    );

    expect(body).toEqual({ name: 'B' });
  });
});
