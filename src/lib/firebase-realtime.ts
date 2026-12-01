"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  QueryConstraint,
  DocumentData,
  FirestoreError,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * React hook for realtime Firestore document updates
 */
export function useRealtimeDoc<T = DocumentData>(
  collectionName: string,
  docId: string | null | undefined
) {
  const [data, setData] = useState<T | null>(null);
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [error, setError] = useState<FirestoreError | null>(null);

  const activeKey = docId ? `${collectionName}:${docId}` : null;

  useEffect(() => {
    if (!docId || !activeKey) {
      return;
    }

    const docRef = doc(db, collectionName, docId);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() } as T);
        } else {
          setData(null);
        }
        setResolvedKey(activeKey);
      },
      (err) => {
        console.error(`Error in useRealtimeDoc [${collectionName}/${docId}]:`, err);
        setError(err);
        setResolvedKey(activeKey);
      }
    );

    return () => unsubscribe();
  }, [collectionName, docId, activeKey]);

  const loading = Boolean(activeKey && resolvedKey !== activeKey);
  return { data: docId ? data : null, loading, error };
}

/**
 * React hook for realtime Firestore collection queries
 */
export function useRealtimeCollection<T = DocumentData>(
  collectionName: string,
  ...queryConstraints: QueryConstraint[]
) {
  const [data, setData] = useState<T[]>([]);
  const [resolvedCollection, setResolvedCollection] = useState<string | null>(null);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    const colRef = collection(db, collectionName);
    const q = queryConstraints.length > 0 ? query(colRef, ...queryConstraints) : query(colRef);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as T[];
        setData(items);
        setResolvedCollection(collectionName);
      },
      (err) => {
        console.error(`Error in useRealtimeCollection [${collectionName}]:`, err);
        setError(err);
        setResolvedCollection(collectionName);
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, queryConstraints.length]);

  const loading = resolvedCollection !== collectionName;
  return { data, loading, error };
}
