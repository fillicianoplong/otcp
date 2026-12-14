/**
 * @vitest-environment jsdom
 */
/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { encodeYdk } from '../exportCodec/index.ts';
import { DeckYdkImport } from './DeckYdkImport.tsx';

describe('DeckYdkImport', () => {
  it('imports a valid YDK file', async () => {
    const onImported = vi.fn();
    const onRefused = vi.fn();
    const lookup = (id: number) => ({
      name: id === 1 ? 'Test Card' : `Card ${id}`,
      type: 'Normal Monster',
    });
    const ydk = encodeYdk({ main: [1], extra: [], side: [], skillId: null });

    render(
      <DeckYdkImport lookup={lookup} onImported={onImported} onRefused={onRefused} />,
    );

    const user = userEvent.setup();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([ydk], 'deck.ydk', { type: 'text/plain' });
    await user.upload(input, file);

    expect(onImported).toHaveBeenCalledOnce();
    expect(onRefused).not.toHaveBeenCalled();
    expect(onImported.mock.calls[0]![0]).toEqual({
      main: [1],
      extra: [],
      side: [],
      skillId: null,
    });
    expect(screen.getByRole('button', { name: 'Import YDK' })).toBeEnabled();
  });
});