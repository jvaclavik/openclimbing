import React from 'react';
import { useRouter } from 'next/router';
import { UserProfileTicksPanel } from '../../src/components/UserProfile/UserProfileTicksPanel';

export default function UserProfilePage() {
  const router = useRouter();
  const { displayName } = router.query;

  if (!router.isReady || typeof displayName !== 'string') {
    return null;
  }

  return <UserProfileTicksPanel displayNameParam={displayName} />;
}
