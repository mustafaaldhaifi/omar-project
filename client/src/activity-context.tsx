import { SessionEnded } from '@mustafaaldhaifi/auth-ui';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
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

/**
 * Keep the selected administrative activity across protected screens.
 * 1. Read the activity list after the administrator signs in.
 * 2. Clear a selection removed from the server's list.
 * 3. Expose retry and selection without storing a stale value on disk.
 */
export function ActivityProvider({ enabled, signedOut, children }: { enabled: boolean; signedOut: () => void; children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  // STEP 1: Only administrators can request the activity catalog.
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    listActivities().then(data => {
      if (!active) return;
      setActivities(data.activities);
      setSelectedId(current => current && data.activities.some(item => item.id === current) ? current : null);
      setError(false);
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof SessionEnded) signedOut();
      else setError(true);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [enabled, revision, signedOut]);

  // STEP 2: The keyed provider remounts when a new session signs in.
  const select = (id: string) => setSelectedId(id);
  const reload = () => { setLoading(true); setRevision(value => value + 1); };
  return <ActivityContext.Provider value={{ activities: enabled ? activities : [], selectedId: enabled ? selectedId : null,
    loading: enabled && loading, error: enabled && error, select, reload }}>{children}</ActivityContext.Provider>;
}

export function useActivity() {
  const context = useContext(ActivityContext);
  if (!context) throw new Error('ActivityProvider is missing');
  return context;
}
