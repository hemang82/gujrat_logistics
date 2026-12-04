'use client';

import ChallanViewSheet from '@/components/admin/ChallanViewSheet';

export default function PrintCrossingChallanPage() {
  return (
    <ChallanViewSheet
      backUrl="/admin/challans/crossing"
      editBaseUrl="/admin/challans/crossing"
      docBadgeLabel="Crossing Memo"
      headingLabel="Crossing Memo"
      notFoundText="Crossing Memo not found."
      backButtonLabel="Back to Crossing Memos"
      autoPrint
    />
  );
}
