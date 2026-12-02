import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type PagesState = {
  byKey: Record<string, unknown>;
};

const initialState: PagesState = {
  byKey: {},
};

const pagesStateSlice = createSlice({
  name: "pagesState",
  initialState,
  reducers: {
    setPageStateKey: (
      state,
      action: PayloadAction<{ key: string; value: unknown }>,
    ) => {
      state.byKey[action.payload.key] = action.payload.value;
    },
    clearPageStateKey: (state, action: PayloadAction<string>) => {
      delete state.byKey[action.payload];
    },
    clearAllPageState: (state) => {
      state.byKey = {};
    },
  },
});

export const { setPageStateKey, clearPageStateKey, clearAllPageState } =
  pagesStateSlice.actions;

export default pagesStateSlice.reducer;