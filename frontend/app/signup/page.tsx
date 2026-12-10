'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signup } from '@/lib/api';
import { AuthFrame } from '@/components/AuthFrame';

const FIELDS = [
  ['name', 'Full name', 'text', 'name'],
  ['email', 'Email', 'email', 'email'],
  ['password', 'Password (at least 6 characters)', 'password', 'new-password'],
  ['confirmPassword', 'Confirm password', 'password', 'new-password'],
] as const;

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [learningPath, setLearningPath] = useState('dsa');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // Preselect the path chosen on the home page (?path=...).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('path') === 'fullstack') setLearningPath('mern');
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill all fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(formData.name, formData.email, formData.password, learningPath);
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The account was not created. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Create your account" lede="Free to use. Pick where you want to start.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <p role="alert" className="text-bad">{error}</p>}
        {FIELDS.map(([key, label, type, autoComplete]) => (
          <label key={key} className="block">
            <span className="mb-2 block text-sm text-muted">{label}</span>
            <input className="field" type={type} name={key} autoComplete={autoComplete} value={formData[key]} onChange={handleChange} />
          </label>
        ))}
        <label className="block">
          <span className="mb-2 block text-sm text-muted">Learning path</span>
          <select className="field" value={learningPath} onChange={(e) => setLearningPath(e.target.value)}>
            <option value="dsa">Data structures and algorithms</option>
            <option value="mern">MERN stack</option>
            <option value="mean">MEAN stack</option>
            <option value="both">Algorithms and full stack</option>
          </select>
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-muted">Already have an account? <Link href="/login" className="text-accent underline underline-offset-4">Log in</Link></p>
    </AuthFrame>
  );
}
