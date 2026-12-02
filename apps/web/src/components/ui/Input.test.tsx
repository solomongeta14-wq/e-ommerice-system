import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';

describe('Accessible Input component', () => {
  it('links label and error alert via aria attributes', () => {
    render(<Input label="Email Address" error="Valid email is required" required />);

    const input = screen.getByLabelText(/Email Address/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Valid email is required');
  });
});
