import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../prisma/prisma.service';
import { SidebarService } from './sidebar.service';

describe('SidebarService', () => {
  let service: SidebarService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SidebarService, { provide: Prisma, useValue: {} }],
    }).compile();

    service = module.get<SidebarService>(SidebarService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
