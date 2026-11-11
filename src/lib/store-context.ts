import { createContext } from 'react';
import type { StoreContextValue } from './store';

// Keep context identity separate from the frequently refreshed store module.
export const StoreContext = createContext<StoreContextValue | null>(null);