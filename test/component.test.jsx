import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GradeField from '../src/test-utils/GradeField';

describe('GradeField component', () => {
  it('keeps decimal separator while typing and updates parsed value', async () => {
    const { getByPlaceholderText, getByTestId } = render(<GradeField />);
    const input = getByPlaceholderText('-');

    await userEvent.type(input, '2.');
    expect(input).toHaveValue('2.');

    // parsed value should reflect raw string in-progress
    expect(getByTestId('parsed').textContent).toBe('2.');

    await userEvent.clear(input);
    await userEvent.type(input, '2,5');

    // parsed should be numeric 2.5
    expect(getByTestId('parsed').textContent).toBe(String(2.5));
  });
});
