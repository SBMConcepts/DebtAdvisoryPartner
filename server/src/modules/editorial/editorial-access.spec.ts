import { ForbiddenException } from '@nestjs/common';
import { db } from '../../prisma/db';
import { EditorialService } from './editorial.service';

jest.mock('../../prisma/db', () => ({
  db: {
    orm: { public: { EditorialSubmission: { where: jest.fn() } } },
    transaction: jest.fn(),
  },
}));

describe('Editorial ownership', () => {
  const service = new EditorialService();
  const submission = {
    id: 'fictional-draft',
    authorId: 'fictional-author',
    status: 'DRAFT',
  };
  beforeEach(() => {
    jest
      .mocked(db.orm.public.EditorialSubmission.where)
      .mockReturnValue({
        first: async () => submission,
        forNoKeyUpdate: () => ({ first: async () => submission }),
      } as never);
    jest
      .mocked(db.transaction)
      .mockImplementation(async (callback) => callback(db as never));
  });
  it('allows the author to read their draft', async () => {
    await expect(
      service.read(
        { id: submission.authorId, role: 'CONTRIBUTOR' },
        submission.id,
      ),
    ).resolves.toEqual(submission);
  });
  it('denies another contributor reading or submitting that draft', async () => {
    const actor = {
      id: 'fictional-other-author',
      role: 'CONTRIBUTOR' as const,
    };
    await expect(service.read(actor, submission.id)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.submitForReview(actor, submission.id)).rejects.toThrow(
      ForbiddenException,
    );
  });
  it('allows an editor to inspect submissions', async () => {
    await expect(
      service.read({ id: 'fictional-editor', role: 'EDITOR' }, submission.id),
    ).resolves.toEqual(submission);
  });
});
