// Le tre porte davanti ai dati dell'account: sessione in lettura, invito ad accedere, email da
// verificare. Solo oltre la terza si chiamano le callable.
import type { User } from 'firebase/auth';
import type { ReactNode } from 'react';

import { useAuth } from '@/auth';
import { LoadingState } from '@/ui';

import { SignInInvite } from './SignInInvite';
import { VerifyEmailNotice } from './VerifyEmailNotice';

interface Props {
  invite: { title?: string; body: string };
  children: (user: User) => ReactNode;
}

export function AccountGate({ invite, children }: Props) {
  const { user, loading, emailVerified } = useAuth();
  if (loading) return <LoadingState rows={2} />;
  if (!user) return <SignInInvite {...invite} />;
  if (!emailVerified) return <VerifyEmailNotice />;
  return <>{children(user)}</>;
}
