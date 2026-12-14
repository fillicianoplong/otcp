/**
 * @vitest-environment jsdom
 */
/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { QuantityStepper } from '../../src/cardFinder/QuantityStepper.tsx';

describe('QuantityStepper', () => {
  it('shows the count and calls add and remove', async () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <QuantityStepper
        quantity={2}
        addLabel="Add one"
        removeLabel="Remove one"
        onAdd={onAdd}
        onRemove={onRemove}
        cardName="Dark Magician"
      />,
    );

    expect(screen.getByRole('group', { name: 'Copies of Dark Magician' })).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Add one' }));
    expect(onAdd).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Remove one' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('disables minus at zero', () => {
    render(
      <QuantityStepper
        quantity={0}
        addLabel="Add one"
        removeLabel="Remove one"
        onAdd={() => undefined}
        onRemove={() => undefined}
      />,
    );

    expect(screen.getByRole('button', { name: 'Remove one' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add one' })).toBeEnabled();
  });
});
