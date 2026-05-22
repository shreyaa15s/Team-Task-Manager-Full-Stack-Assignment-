import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { authAPI } from '../api';

const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: localStorage.getItem('token') || null,
  loading: true, // true on first load while we verify the token
  isAuthenticated: false,
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        loading: false,
      };
    case 'LOGOUT':
      localStorage.removeItem('token');
      return { ...initialState, loading: false, token: null };
    case 'USER_LOADED':
      return { ...state, user: action.payload, isAuthenticated: true, loading: false };
    case 'AUTH_ERROR':
      localStorage.removeItem('token');
      return { ...initialState, loading: false, token: null };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Load user on mount (if token exists)
  const loadUser = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      dispatch({ type: 'AUTH_ERROR' });
      return;
    }
    try {
      const { data } = await authAPI.getMe();
      dispatch({ type: 'USER_LOADED', payload: data.data.user });
    } catch {
      dispatch({ type: 'AUTH_ERROR' });
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    dispatch({ type: 'LOGIN_SUCCESS', payload: data.data });
    return data.data.user;
  };

  const register = async (userData) => {
    const { data } = await authAPI.register(userData);
    dispatch({ type: 'LOGIN_SUCCESS', payload: data.data });
    return data.data.user;
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  const updateUser = (updates) => {
    dispatch({ type: 'UPDATE_USER', payload: updates });
  };

  const isAdmin = state.user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, updateUser, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
