import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center px-4" style={{background: 'radial-gradient(ellipse at top, #2e1065 0%, #0a0a0a 60%)'}}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-900/50">
              <span className="text-white font-bold">II</span>
            </div>
            <span className="font-display font-bold text-2xl text-white">Invest<span className="text-primary-400">In</span></span>
          </Link>
          <h1 className="text-2xl font-bold text-white mt-6">Welcome back</h1>
          <p className="text-dark-300 mt-1 text-sm">Sign in to your investment dashboard</p>
        </div>

        <div className="card border-primary-900/30 glow-purple">
          {error && (
            <div className="bg-red-900/30 border border-red-700/40 text-red-400 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handleChange} className="input-field" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" name="password" placeholder="Enter your password" value={form.password} onChange={handleChange} className="input-field" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Signing in...</> : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-dark-300 mt-4">
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary-400 font-semibold hover:text-primary-300">Sign up free</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
