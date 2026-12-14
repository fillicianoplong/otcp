/**
 * @vitest-environment jsdom
 */
/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DeckExportMenu } from './DeckExportMenu.tsx';

describe('DeckExportMenu', () => {
  it('downloads a YDK without requiring sign-in', async () => {
    const click = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:deck');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(click);

    const onStatus = vi.fn();
    render(
      <DeckExportMenu
        lists={{ main: [46986420], extra: [], side: [], skillId: null }}
        lookup={() => ({ name: 'Dark Magician', type: 'Normal Monster' })}
        ydkFilename="deck.ydk"
        onStatus={onStatus}
      />,
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(screen.getByRole('menuitem', { name: 'Download YDK file' }));

    expect(click).toHaveBeenCalled();
    expect(onStatus).toHaveBeenCalledWith(expect.stringContaining('Downloaded'), 'ok');
  });
});
