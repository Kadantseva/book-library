import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse } from '../../services/api';

interface AuthState {
  token: string | null;
}

function readStoredToken(): string | null {
  return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem('book-library-token');
}

const initialState: AuthState = { token: readStoredToken() };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authLoggedIn: (state, action: PayloadAction<AuthResponse>) => {
      state.token = action.payload.token;
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('book-library-token', action.payload.token);
      }
    },
    authLoggedOut: (state) => {
      state.token = null;
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('book-library-token');
    },
  },
});

export const { authLoggedIn, authLoggedOut } = authSlice.actions;
export default authSlice.reducer;
