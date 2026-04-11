import { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  Navigate,
} from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Signup from './components/Signup';
import Users from './components/Users';
import Records from './components/Records';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import VerifyEmail from './components/VerifyEmail';
import apiClient from './api/client';
import {
  getStoredToken,
  getStoredUser,
  persistAuth,
  clearAuth,
} from './utils/auth';

const navLinkClass = ({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
  isActive
    ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
}`;

const ProtectedRoute = ({ isAuthenticated, isLoading, children }) => {
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-2xl px-8 py-6 shadow-sm text-slate-700 font-semibold">
          Loading your workspace...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const RoleRoute = ({ allowedRoles, currentUser, children }) => {
  if (!currentUser || !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const Layout = ({ children, currentUser, onLogout, onLogoutAll }) => {
  const roleLabel = (currentUser?.role || '').toUpperCase();

  return (
    <div className="min-h-screen text-slate-800">
      <aside className="fixed inset-y-0 left-0 w-[270px] bg-white/95 border-r border-slate-200/70 shadow-xl shadow-slate-900/5 hidden md:flex md:flex-col z-40">
        <div className="px-7 pt-8 pb-7 border-b border-slate-200/70">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-700 text-white flex items-center justify-center shadow-lg shadow-teal-600/30">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900">Finance Hub</p>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 mt-1">Data Control Center</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-5 space-y-2">
          <NavLink to="/" className={navLinkClass}>
            <span className="material-symbols-outlined">dashboard</span>
            <span className="text-sm font-semibold">Dashboard</span>
          </NavLink>
          <NavLink to="/records" className={navLinkClass}>
            <span className="material-symbols-outlined">receipt_long</span>
            <span className="text-sm font-semibold">Records</span>
          </NavLink>
          {currentUser?.role === 'admin' && (
            <NavLink to="/users" className={navLinkClass}>
              <span className="material-symbols-outlined">groups</span>
              <span className="text-sm font-semibold">Users</span>
            </NavLink>
          )}
        </nav>

        <div className="m-5 p-4 rounded-2xl bg-gradient-to-br from-slate-100 to-cyan-50 border border-slate-200">
          <p className="text-xs text-slate-600">Signed in as</p>
          <p className="font-bold text-slate-900 mt-1 truncate">{currentUser?.name}</p>
          <p className="text-xs text-teal-700 uppercase tracking-[0.14em] mt-1">{roleLabel}</p>
        </div>
      </aside>

      <header className="fixed top-0 left-0 right-0 md:left-[270px] h-20 bg-white/85 backdrop-blur-xl border-b border-slate-200/70 z-30">
        <div className="h-full px-5 md:px-9 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Financial Workspace</p>
            <p className="text-lg font-bold text-slate-900">Welcome back</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-bold tracking-[0.12em] uppercase">{roleLabel}</span>
            <button
              type="button"
              onClick={onLogoutAll}
              className="hidden sm:inline-flex px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Logout all
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold tracking-[0.1em] hover:bg-slate-800 transition-colors"
            >
              LOGOUT
            </button>
          </div>
        </div>
      </header>

      <main className="pt-24 pb-8 px-4 md:pl-[294px] md:pr-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
};

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(getStoredToken());
  const [currentUser, setCurrentUser] = useState(getStoredUser());

  useEffect(() => {
    const initializeAuth = async () => {
      const existingToken = getStoredToken();
      if (!existingToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await apiClient.get('/auth/me');
        const user = response?.data?.data;
        if (user) {
          persistAuth({ token: existingToken, user });
          setToken(existingToken);
          setCurrentUser(user);
        }
      } catch {
        clearAuth();
        setToken(null);
        setCurrentUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const handleAuthSuccess = ({ token: nextToken, user }) => {
    persistAuth({ token: nextToken, user });
    setToken(nextToken);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    try {
      apiClient.post('/auth/logout').catch(() => {
        // Ignore logout API errors on client side
      });
    } finally {
      clearAuth();
      setToken(null);
      setCurrentUser(null);
    }
  };

  const handleLogoutAll = () => {
    apiClient
      .post('/auth/logout-all')
      .catch(() => {
        // Ignore errors; we still clear local state
      })
      .finally(() => {
        clearAuth();
        setToken(null);
        setCurrentUser(null);
      });
  };

  const isAuthenticated = Boolean(token && currentUser);

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <Login onAuthSuccess={handleAuthSuccess} />}
        />
        <Route
          path="/signup"
          element={isAuthenticated ? <Navigate to="/" replace /> : <Signup />}
        />

        <Route
          path="/forgot-password"
          element={isAuthenticated ? <Navigate to="/" replace /> : <ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={isAuthenticated ? <Navigate to="/" replace /> : <ResetPassword />}
        />

        <Route
          path="/verify-email"
          element={isAuthenticated ? <Navigate to="/" replace /> : <VerifyEmail />}
        />

        <Route
          path="/"
          element={(
            <ProtectedRoute isAuthenticated={isAuthenticated} isLoading={isLoading}>
              <Layout currentUser={currentUser} onLogout={handleLogout} onLogoutAll={handleLogoutAll}>
                <Dashboard currentUser={currentUser} />
              </Layout>
            </ProtectedRoute>
          )}
        />

        <Route
          path="/records"
          element={(
            <ProtectedRoute isAuthenticated={isAuthenticated} isLoading={isLoading}>
              <Layout currentUser={currentUser} onLogout={handleLogout} onLogoutAll={handleLogoutAll}>
                <Records currentUser={currentUser} />
              </Layout>
            </ProtectedRoute>
          )}
        />

        <Route
          path="/users"
          element={(
            <ProtectedRoute isAuthenticated={isAuthenticated} isLoading={isLoading}>
              <RoleRoute allowedRoles={['admin']} currentUser={currentUser}>
                <Layout currentUser={currentUser} onLogout={handleLogout} onLogoutAll={handleLogoutAll}>
                  <Users currentUser={currentUser} />
                </Layout>
              </RoleRoute>
            </ProtectedRoute>
          )}
        />

        <Route path="*" element={<Navigate to={isAuthenticated ? '/' : '/login'} replace />} />
      </Routes>
    </Router>
  );
}

export default App;
