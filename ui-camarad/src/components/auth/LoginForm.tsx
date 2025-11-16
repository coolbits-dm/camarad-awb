import { useState } from 'react';
import { useUserContext } from '../../context/UserContext';
import { Input } from '../ui/input';
import { Button } from '../ui/button';

export function LoginForm() {
  const { login, loading, error } = useUserContext();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus(null);
    try {
      await login(email);
    } catch (err) {
      setStatus(
        err instanceof Error ? err.message : 'Unable to authenticate.'
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-cyan-400">
      <div className="w-full max-w-md space-y-6 rounded border border-cyan-700 bg-black/70 p-8">
        <h1 className="text-3xl font-bold text-cyan-200">Camarad Console</h1>
        <p className="text-sm text-cyan-300">
          Sign in with your operator email to access workspaces and billing
          controls.
        </p>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1">
            <label className="text-xs uppercase tracking-wide text-cyan-400">
              Email
            </label>
            <Input
              type="email"
              required
              placeholder="operator@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
            />
          </div>
          <Button
            type="submit"
            className="w-full bg-cyan-500 py-3 text-lg font-semibold text-black hover:bg-cyan-400 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        {(status || error) && (
          <p className="text-sm text-red-400">{status || error}</p>
        )}
      </div>
    </div>
  );
}
