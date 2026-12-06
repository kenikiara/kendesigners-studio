import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

/** Load data from SQLite every time the screen gains focus. Call `reload()` after a write. */
export function useData<T>(loader: (db: SQLiteDatabase) => Promise<T>): { data: T | undefined; reload: () => Promise<void> } {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => setData(await loader(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { data, reload };
}
