'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthFrame } from '@/components/AuthFrame';
import { login } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.email || !formData.password) {
      setError('Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const result = await login(formData.email, formData.password);
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
      }
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Welcome back" lede="Log in to pick up where you left off.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <p role="alert" className="text-bad">{error}</p>}
        <label className="block">
          <span className="mb-2 block text-sm text-muted">Email</span>
          <input className="field" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm text-muted">Password</span>
          <input className="field" type="password" name="password" autoComplete="current-password" value={formData.password} onChange={handleChange} />
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-6 text-muted">New here? <Link href="/signup" className="text-accent underline underline-offset-4">Create an account</Link></p>
      <p className="mt-4 border-t border-line pt-4 text-sm text-muted">Demo account: demo@example.com, password demo123</p>
    </AuthFrame>
  );
}
