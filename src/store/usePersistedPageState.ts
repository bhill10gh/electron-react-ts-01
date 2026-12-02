import {
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useAppDispatch, useAppSelector } from "./hooks";
import { setPageStateKey } from "./slices/pagesStateSlice";

function resolveInitial<T>(initialState: T | (() => T)): T {
  return typeof initialState === "function"
    ? (initialState as () => T)()
    : initialState;
}

/**
 * Like useState, but synced to Redux so state survives React Router unmounts.
 */
export function usePersistedPageState<T>(
  stateKey: string,
  initialState: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const dispatch = useAppDispatch();
  const persisted = useAppSelector(
    (state) => state.pagesState.byKey[stateKey] as T | undefined,
  );

  const [value, setValue] = useState<T>(() =>
    persisted !== undefined ? persisted : resolveInitial(initialState),
  );

  useEffect(() => {
    dispatch(setPageStateKey({ key: stateKey, value }));
  }, [dispatch, stateKey, value]);

  return [value, setValue];
}