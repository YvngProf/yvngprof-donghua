import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/button';

export function SignupPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setMessage('Accounts are not set up yet. Add your Supabase keys in .env.');
      return;
    }
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setMessage('Creating account...');
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) {
        setMessage(error.message);
        return;
      }
      if (!data.session) {
        setMessage('Check your email to confirm your account, then log in.');
        return;
      }
      navigate('/');
    } catch (err) {
      setMessage(err.message || 'Sign up failed.');
    } finally {
      setSubmitting(false);
    }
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
        <h2 className="mb-6 text-center text-2xl font-semibold text-gray-800">Create account</h2>
        <form onSubmit={handleSignup}>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            autoComplete="email"
            required
            className="my-3 w-full rounded-full border border-gray-500/30 bg-transparent px-4 py-2.5 text-gray-800 outline-none focus:border-black"
          />
          <input
            id="signup-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password (6+ chars)"
            autoComplete="new-password"
            minLength={6}
            required
            className="mt-1 w-full rounded-full border border-gray-500/30 bg-transparent px-4 py-2.5 text-gray-800 outline-none focus:border-black"
          />
          <input
            id="signup-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm your password"
            autoComplete="new-password"
            minLength={6}
            required
            className="mt-3 w-full rounded-full border border-gray-500/30 bg-transparent px-4 py-2.5 text-gray-800 outline-none focus:border-black"
          />
          {message && (
            <p className="mt-3 text-center text-xs text-gray-600" role="status">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="mb-3 mt-4 w-full cursor-pointer rounded-full bg-black py-2.5 font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-500 underline">
            Log in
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
          Sign up with Google
        </button>
      </div>
    </div>
  );
}
