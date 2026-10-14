import {
  canAuthorEditorialContent,
  canPublishEditorialContent,
  canReviewEditorialContent,
  canSubmitForReview,
  requiresPublishedObject,
  statusForReview,
} from './editorial-state';

describe('editorial workflow rules', () => {
  it('allows contributors to draft but not review content', () => {
    expect(canAuthorEditorialContent('CONTRIBUTOR')).toBe(true);
    expect(canReviewEditorialContent('CONTRIBUTOR')).toBe(false);
  });

  it('only permits review submission from editable states', () => {
    expect(canSubmitForReview('DRAFT')).toBe(true);
    expect(canSubmitForReview('CHANGES_REQUESTED')).toBe(true);
    expect(canSubmitForReview('APPROVED')).toBe(false);
  });

  it('maps every review decision to its persistent status', () => {
    expect(statusForReview('APPROVED')).toBe('APPROVED');
    expect(statusForReview('CHANGES_REQUESTED')).toBe('CHANGES_REQUESTED');
    expect(statusForReview('REJECTED')).toBe('REJECTED');
  });

  it('allows publication only after approval', () => {
    expect(canPublishEditorialContent('SUBMITTED')).toBe(false);
    expect(canPublishEditorialContent('APPROVED')).toBe(true);
  });

  it('requires promoted storage for library resources only', () => {
    expect(requiresPublishedObject('ARTICLE')).toBe(false);
    expect(requiresPublishedObject('LIBRARY_RESOURCE')).toBe(true);
  });
});
