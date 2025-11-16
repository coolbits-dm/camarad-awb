import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import {
  listWorkspaces,
  type WorkspaceSummary
} from '../lib/workspaceClient';
import { useUserContext } from './UserContext';

const STORAGE_KEY = 'camarad.currentWorkspaceId';

type WorkspaceContextValue = {
  currentWorkspaceId: string | null;
  setCurrentWorkspaceId: (id: string | null) => void;
  availableWorkspaces: WorkspaceSummary[];
  loading: boolean;
  error: string | null;
  refreshWorkspaces: () => Promise<void>;
  currentWorkspaceRole: string | null;
};

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

type Props = {
  children: ReactNode;
};

export function WorkspaceProvider({ children }: Props) {
  const [availableWorkspaces, setAvailableWorkspaces] = useState<
    WorkspaceSummary[]
  >([]);
  const [currentWorkspaceId, setCurrentWorkspaceIdState] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useUserContext();

  useEffect(() => {
    if (currentWorkspaceId) {
      localStorage.setItem(STORAGE_KEY, currentWorkspaceId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [currentWorkspaceId]);

  const refreshWorkspaces = useCallback(async () => {
    if (!token) {
      setAvailableWorkspaces([]);
      setCurrentWorkspaceIdState(null);
      setError('Sign in to load workspaces.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const rows = await listWorkspaces({ token });
      setAvailableWorkspaces(rows);

      setCurrentWorkspaceIdState((previous) => {
        if (previous && rows.some((row) => row.id === previous)) {
          return previous;
        }
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && rows.some((row) => row.id === stored)) {
          return stored;
        }
        return rows[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
      setAvailableWorkspaces([]);
      setCurrentWorkspaceIdState(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshWorkspaces();
  }, [refreshWorkspaces, token]);

  const setCurrentWorkspaceId = useCallback((id: string | null) => {
    setCurrentWorkspaceIdState(id);
  }, []);

  const currentWorkspaceRole = useMemo(() => {
    if (!currentWorkspaceId) {
      return null;
    }
    return (
      availableWorkspaces.find((workspace) => workspace.id === currentWorkspaceId)
        ?.currentRole ?? null
    );
  }, [availableWorkspaces, currentWorkspaceId]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      currentWorkspaceId,
      setCurrentWorkspaceId,
      availableWorkspaces,
      loading,
      error,
      refreshWorkspaces,
      currentWorkspaceRole
    }),
    [
      availableWorkspaces,
      currentWorkspaceId,
      currentWorkspaceRole,
      error,
      loading,
      refreshWorkspaces,
      setCurrentWorkspaceId
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaceContext(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspaceContext must be used within WorkspaceProvider');
  }
  return context;
}
