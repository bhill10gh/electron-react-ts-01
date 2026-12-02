import { configureStore } from "@reduxjs/toolkit";
import appReducer from "./slices/appSlice";
import pagesStateReducer from "./slices/pagesStateSlice";
import minesweeperGameReducer from "../minesweeper-react/features/game/gameSlice";

export const store = configureStore({
  reducer: {
    app: appReducer,
    pagesState: pagesStateReducer,
    minesweeper: minesweeperGameReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["pagesState/setPageStateKey"],
        ignoredPaths: ["pagesState.byKey"],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;
