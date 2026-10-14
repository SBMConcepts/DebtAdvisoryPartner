export type EditorialActorRole = 'ADMIN' | 'EDITOR' | 'CONTRIBUTOR';
export type EditorialStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED';
export type EditorialReviewDecision =
  'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';
export type EditorialSubmissionType = 'ARTICLE' | 'LIBRARY_RESOURCE';

export function canAuthorEditorialContent(role: EditorialActorRole) {
  return role === 'ADMIN' || role === 'EDITOR' || role === 'CONTRIBUTOR';
}

export function canReviewEditorialContent(role: EditorialActorRole) {
  return role === 'ADMIN' || role === 'EDITOR';
}

export function canSubmitForReview(status: EditorialStatus) {
  return status === 'DRAFT' || status === 'CHANGES_REQUESTED';
}

export function statusForReview(
  decision: EditorialReviewDecision,
): EditorialStatus {
  switch (decision) {
    case 'APPROVED':
      return 'APPROVED';
    case 'CHANGES_REQUESTED':
      return 'CHANGES_REQUESTED';
    case 'REJECTED':
      return 'REJECTED';
  }
}

export function canPublishEditorialContent(status: EditorialStatus) {
  return status === 'APPROVED';
}

export function requiresPublishedObject(type: EditorialSubmissionType) {
  return type === 'LIBRARY_RESOURCE';
}
