import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode
} from 'react';

const STORAGE_TOKEN_KEY = 'camarad.authToken';

const BASE_URL =
  import.meta.env.VITE_BILLING_BASE_URL ?? 'http://localhost:3001';

type UserRecord = {
  id: string;
  email: string;
  displayName: string | null;
};

type State = {
  user: UserRecord | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  needsWorkspaceSetup: boolean;
};

type Action =
  | { type: 'LOAD_START' }
  | {
      type: 'LOAD_SUCCESS';
      payload: {
        token: string;
        user: UserRecord;
        needsWorkspaceSetup: boolean;
      };
    }
  | { type: 'LOAD_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'SET_WORKSPACE_CREATED' }
  | { type: 'INITIALIZE' };

const initialState: State = {
  user: null,
  token: null,
  loading: true,
  error: null,
  needsWorkspaceSetup: false
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'LOAD_START':
      return { ...state, loading: true, error: null };
    case 'LOAD_SUCCESS':
      return {
        user: action.payload.user,
        token: action.payload.token,
        loading: false,
        error: null,
        needsWorkspaceSetup: action.payload.needsWorkspaceSetup
      };
    case 'LOAD_FAILURE':
      return { ...state, loading: false, error: action.payload };
    case 'LOGOUT':
      return { ...initialState, loading: false };
    case 'SET_WORKSPACE_CREATED':
      return { ...state, needsWorkspaceSetup: false };
    case 'INITIALIZE':
      return { ...state, loading: false, error: null };
    default:
      return state;
  }
}

async function request(
  path: string,
  init: RequestInit = {},
  token?: string | null
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined)
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message =
      body?.message ||
      body?.error ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return response.json();
}

type UserContextValue = {
  user: UserRecord | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  needsWorkspaceSetup: boolean;
  login: (email: string) => Promise<void>;
  logout: () => void;
  markWorkspaceSetupComplete: () => void;
};

const UserContext = createContext<UserContextValue | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
  const storedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
  if (!storedToken) {
      dispatch({ type: 'INITIALIZE' });
      return;
    }
    dispatch({ type: 'LOAD_START' });
    request('/auth/me', {}, storedToken)
      .then((payload) => {
        dispatch({
          type: 'LOAD_SUCCESS',
          payload: {
            token: storedToken,
            user: {
              id: payload.user.id,
              email: payload.user.email,
              displayName: payload.user.displayName ?? null
            },
            needsWorkspaceSetup: Boolean(payload.needsWorkspaceSetup)
          }
        });
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        dispatch({ type: 'LOGOUT' });
      });
  }, []);

  const login = useCallback(async (email: string) => {
    dispatch({ type: 'LOAD_START' });
    try {
      const payload = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      localStorage.setItem(STORAGE_TOKEN_KEY, payload.token);
      dispatch({
        type: 'LOAD_SUCCESS',
        payload: {
          token: payload.token,
          user: {
            id: payload.user.id,
            email: payload.user.email,
            displayName: payload.user.displayName || null
          },
          needsWorkspaceSetup: Boolean(payload.needsWorkspaceSetup)
        }
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to authenticate.';
      dispatch({ type: 'LOAD_FAILURE', payload: message });
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    dispatch({ type: 'LOGOUT' });
  }, []);

  const markWorkspaceSetupComplete = useCallback(() => {
    dispatch({ type: 'SET_WORKSPACE_CREATED' });
  }, []);

  const value = useMemo(
    () => ({
      user: state.user,
      token: state.token,
      loading: state.loading,
      error: state.error,
      needsWorkspaceSetup: state.needsWorkspaceSetup,
      login,
      logout,
      markWorkspaceSetupComplete
    }),
    [state, login, logout, markWorkspaceSetupComplete]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserContext(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUserContext must be used within a UserProvider');
  }
  return ctx;
}
