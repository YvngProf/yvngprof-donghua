import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/button';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setMessage('Accounts are not set up yet. Add your Supabase keys in .env.');
      return;
    }
    setSubmitting(true);
    setMessage('Signing in...');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message);
        return;
      }
      navigate('/');
    } catch (err) {
      setMessage(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setMessage('Accounts are not set up yet. Add your Supabase keys in .env.');
      return;
    }
    if (!email.trim()) {
      setMessage('Enter your email above first to reset your password.');
      return;
    }
    setMessage('Sending password reset email...');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setMessage(
      error ? error.message : 'Check your email for a password reset link.'
    );
  };

  const handleOAuth = async (provider) => {
    if (!supabase) {
      setMessage('Accounts are not set up yet. Add your Supabase keys in .env.');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) setMessage(error.message);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <Button variant="outline" size="sm" asChild className="absolute left-5 top-5">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Link>
      </Button>
      <div className="mx-4 w-full max-w-96 rounded-xl bg-white p-4 text-left text-sm text-gray-500 shadow-[0px_0px_10px_0px] shadow-black/10 md:p-6">
        <h2 className="mb-6 text-center text-2xl font-semibold text-gray-800">Welcome back</h2>
        <form onSubmit={handleLogin}>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            autoComplete="email"
            required
            className="my-3 w-full rounded-full border border-gray-500/30 bg-transparent px-4 py-2.5 text-gray-800 outline-none focus:border-black"
          />
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            minLength={6}
            required
            className="mt-1 w-full rounded-full border border-gray-500/30 bg-transparent px-4 py-2.5 text-gray-800 outline-none focus:border-black"
          />
          <div className="py-4 text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="cursor-pointer border-0 bg-transparent p-0 text-blue-600 underline"
            >
              Forgot Password
            </button>
          </div>
          {message && (
            <p className="mb-3 text-center text-xs text-gray-600" role="status">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="mb-3 w-full cursor-pointer rounded-full bg-black py-2.5 font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-4 text-center">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="text-blue-500 underline">
            Sign up
          </Link>
        </p>

        <button
          type="button"
          onClick={() => handleOAuth('google')}
          className="mb-1 mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-gray-500/30 bg-white py-2.5 text-gray-800 transition hover:bg-gray-50"
        >
          <img
            className="h-4 w-4"
            src="https://raw.githubusercontent.com/prebuiltui/prebuiltui/main/assets/login/googleFavicon.png"
            alt="googleFavicon"
          />
          Log in with Google
        </button>
      </div>
    </div>
  );
}
