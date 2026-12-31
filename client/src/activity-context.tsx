import { SessionEnded } from '@mustafaaldhaifi/auth-ui';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { Activity, listActivities } from './services/activities';

type ActivityState = {
  activities: Activity[];
  selectedId: string | null;
  loading: boolean;
  error: boolean;
  select: (id: string) => void;
  reload: () => void;
};
const ActivityContext = createContext<ActivityState | null>(null);

const selectionKey = 'selected_activity';
let pendingWrite = Promise.resolve();

// Serialize native writes so logout always follows the last selection.
function saveSelection(id: string | null) {
  if (Platform.OS === 'web') {
    try {
      if (id === null) localStorage.removeItem(selectionKey);
      else localStorage.setItem(selectionKey, id);
    } catch {
      console.warn('Could not update the saved activity.');
    }
    return;
  }
  pendingWrite = pendingWrite.then(() => id === null
    ? SecureStore.deleteItemAsync(selectionKey)
    : SecureStore.setItemAsync(selectionKey, id)
  ).catch(() => { console.warn('Could not update the saved activity.'); });
}

export function clearSavedActivity() {
  saveSelection(null);
}

async function readSelection() {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(selectionKey);
    await pendingWrite;
    return await SecureStore.getItemAsync(selectionKey);
  } catch {
    console.warn('Could not read the saved activity.');
    return null;
  }
}

/** Restore the admin selection only after checking the current catalog. */
export function ActivityProvider({ enabled, signedOut, children }: { enabled: boolean; signedOut: () => void; children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selection = useRef<string | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  // STEP 1: Only administrators can request the activity catalog.
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    Promise.all([listActivities(), selection.current === undefined ? readSelection() : null]).then(([data, saved]) => {
      if (!active) return;
      const id = selection.current === undefined ? saved : selection.current;
      const valid = id !== null && data.activities.some(item => item.id === id);
      if (id !== null && !valid) clearSavedActivity();
      selection.current = valid ? id : null;
      setActivities(data.activities);
      setSelectedId(selection.current);
      setError(false);
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof SessionEnded) signedOut();
      else setError(true);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [enabled, revision, signedOut]);

  // STEP 2: A new selection takes precedence over an in-flight storage read.
  const select = (id: string) => {
    if (!enabled) return;
    selection.current = id;
    setSelectedId(id);
    saveSelection(id);
  };
  const reload = () => { setLoading(true); setRevision(value => value + 1); };
  return <ActivityContext.Provider value={{ activities: enabled ? activities : [], selectedId: enabled ? selectedId : null,
    loading: enabled && loading, error: enabled && error, select, reload }}>{children}</ActivityContext.Provider>;
}

export function useActivity() {
  const context = useContext(ActivityContext);
  if (!context) throw new Error('ActivityProvider is missing');
  return context;
}
