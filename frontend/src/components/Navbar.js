import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  const scrollToId = (id) => {
    if (location.pathname !== '/') {
      navigate('/#' + id);
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navLinks = user ? [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/real-estate', label: 'Real Estate' },
    { to: '/gold', label: 'Gold' },
    { to: '/strategies', label: 'Strategies' },
    { to: '/portfolio', label: 'Portfolio' },
  ] : [
    { type: 'scroll', id: 'about', label: 'About' },
    { type: 'scroll', id: 'services', label: 'Services' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-dark-900/95 backdrop-blur-md border-b border-dark-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-lg shadow-primary-900/50">
              <span className="text-white font-bold text-sm">IW</span>
            </div>
            <span className="font-display font-bold text-xl text-white">Invest<span className="text-primary-400">Wise</span></span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              link.type === 'scroll' ? (
                <button key={link.id} onClick={() => scrollToId(link.id)}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all text-dark-200 hover:text-white hover:bg-dark-700">
                  {link.label}
                </button>
              ) : (
                <Link key={link.to} to={link.to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive(link.to)
                      ? 'bg-primary-900/60 text-primary-300 border border-primary-700/40'
                      : 'text-dark-200 hover:text-white hover:bg-dark-700'
                  }`}>
                  {link.label}
                </Link>
              )
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-sm text-dark-300">
                  Hello, <span className="font-semibold text-primary-300">{user.name.split(' ')[0]}</span>
                </div>
                <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4">Logout</button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-2 px-4">Login</Link>
                <Link to="/signup" className="btn-primary text-sm py-2 px-4">Get Started</Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2 rounded-lg text-dark-300 hover:bg-dark-700" onClick={() => setMenuOpen(!menuOpen)}>
            <div className="w-5 h-0.5 bg-current mb-1" />
            <div className="w-5 h-0.5 bg-current mb-1" />
            <div className="w-5 h-0.5 bg-current" />
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden py-3 border-t border-dark-700">
            {navLinks.map(link => (
              link.type === 'scroll' ? (
                <button key={link.id} onClick={() => { scrollToId(link.id); setMenuOpen(false); }}
                  className="block w-full text-left px-4 py-2.5 text-sm font-medium rounded-lg text-dark-200 hover:bg-dark-700">
                  {link.label}
                </button>
              ) : (
                <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)}
                  className={`block px-4 py-2.5 text-sm font-medium rounded-lg ${
                    isActive(link.to) ? 'bg-primary-900/60 text-primary-300' : 'text-dark-200 hover:bg-dark-700'
                  }`}>
                  {link.label}
                </Link>
              )
            ))}
            <div className="mt-3 pt-3 border-t border-dark-700 flex gap-2 px-4">
              {user ? (
                <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4 w-full">Logout</button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary text-sm py-2 px-4 flex-1 text-center">Login</Link>
                  <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary text-sm py-2 px-4 flex-1 text-center">Sign Up</Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
