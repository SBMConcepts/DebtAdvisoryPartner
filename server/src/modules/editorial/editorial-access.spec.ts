import { ConflictException, ForbiddenException } from '@nestjs/common';
import { db } from '../../prisma/db';
import { EditorialService } from './editorial.service';

jest.mock('../../prisma/db', () => ({
  db: {
    orm: {
      public: {
        EditorialSubmission: { where: jest.fn() },
        EditorialAuditEvent: { create: jest.fn() },
      },
    },
    transaction: jest.fn(),
  },
}));

describe('Editorial ownership', () => {
  const service = new EditorialService();
  const submission = {
    id: 'fictional-draft',
    authorId: 'fictional-author',
    status: 'DRAFT',
    type: 'ARTICLE',
    revision: 1,
    articleBody: ['Educational content. '.repeat(20)],
  };
  const update = jest.fn();
  beforeEach(() => {
    submission.status = 'DRAFT';
    submission.revision = 1;
    submission.articleBody = ['Educational content. '.repeat(20)];
    update
      .mockReset()
      .mockImplementation(async (input: object) =>
        Object.assign(submission, input),
      );
    jest.mocked(db.orm.public.EditorialSubmission.where).mockReturnValue({
      first: async () => submission,
      forNoKeyUpdate: () => ({ first: async () => submission }),
      update,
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

  const author = { id: submission.authorId, role: 'CONTRIBUTOR' as const };
  const input = {
    type: 'ARTICLE' as const,
    title: 'A practical debt guide',
    slug: 'practical-debt-guide',
    summary: 'Practical educational guidance for South African readers.',
    category: 'Education',
    articleBody: ['Careful guidance. '.repeat(30)],
    revision: 1,
  };

  it('updates an owned draft, computes read time and advances its revision', async () => {
    await expect(
      service.updateDraft(author, submission.id, input),
    ).resolves.toMatchObject({ revision: 2 });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ readTimeMinutes: 1, revision: 2 }),
    );
    await expect(
      service.updateDraft(author, submission.id, input),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks other authors and noneditable states', async () => {
    await expect(
      service.updateDraft(
        { id: 'another-author', role: 'CONTRIBUTOR' },
        submission.id,
        input,
      ),
    ).rejects.toThrow(ForbiddenException);
    submission.status = 'SUBMITTED';
    await expect(
      service.updateDraft(author, submission.id, input),
    ).rejects.toThrow(ConflictException);
  });

  it('enforces submission length and revision server-side', async () => {
    submission.articleBody = ['Too short'];
    await expect(
      service.submitForReview(author, submission.id, 1),
    ).rejects.toThrow(ConflictException);
    submission.articleBody = input.articleBody;
    await expect(
      service.submitForReview(author, submission.id, 2),
    ).rejects.toThrow(ConflictException);
    await expect(
      service.submitForReview(author, submission.id, 1),
    ).resolves.toMatchObject({ status: 'SUBMITTED', revision: 2 });
  });
});
