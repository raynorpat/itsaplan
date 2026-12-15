'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { passkey, signOut, useSession } from '@/lib/auth-client';
import { APP_NAME } from '@/utils/app';
import { Button } from '@/components/ui/button';

// better-auth refuses to register a passkey on a session created more than
// `session.freshAge` ago (one day by default). The only way to get a fresh session
// is to sign in again.
const SESSION_NOT_FRESH = 'SESSION_NOT_FRESH';

export default function AccountSecurityAddPasskey({ onAdded }: { onAdded: () => void }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!session) throw new Error('Not signed in');
      // The name becomes the WebAuthn userName shown in the OS/browser picker.
      const result = await passkey.addPasskey({ name: `${APP_NAME} · ${session.user.email}` });
      if (result?.error?.code === SESSION_NOT_FRESH) {
        setNeedsSignIn(true);
        return;
      }
      if (result?.error) throw new Error(result.error.message ?? 'Could not add passkey.');
      onAdded();
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not add passkey.'),
  });

  async function signInAgain() {
    await signOut();
    router.push('/login');
    router.refresh();
  }

  if (needsSignIn) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button variant="outline" size="sm" onClick={signInAgain}>
          Sign in again
        </Button>
        <p className="max-w-60 text-right text-xs text-muted-foreground">
          You signed in over a day ago. Sign in again to add a passkey.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => {
          setError(null);
          addMutation.mutate();
        }}
        disabled={addMutation.isPending}
      >
        <Plus className="size-3.5" />
        {addMutation.isPending ? 'Waiting for passkey…' : 'Add passkey'}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
