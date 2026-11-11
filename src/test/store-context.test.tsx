import { createElement } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

afterEach(() => {
  cleanup();
  vi.doUnmock('react');
  vi.doUnmock('@/lib/store-context');
  vi.resetModules();
});

it('keeps a mounted provider connected when the store module is refreshed', async () => {
  const react = await import('react');
  const contextModule = await import('@/lib/store-context');
  const before = await import('@/lib/store');

  // A refresh re-evaluates the edited store, not its unchanged dependencies.
  vi.resetModules();
  vi.doMock('react', () => react);
  vi.doMock('@/lib/store-context', () => contextModule);
  const after = await import('@/lib/store');
  const state = { ...before.makeInitial(), name: 'My preserved profile' };

  function Consumer() {
    return createElement('span', null, after.useStore().name);
  }

  render(createElement(contextModule.StoreContext.Provider, {
    value: state as ReturnType<typeof before.useStore>,
  }, createElement(Consumer)));

  expect(screen.getByText('My preserved profile')).toBeInTheDocument();
});