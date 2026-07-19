import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Waveform } from '../src/components/Waveform';

describe('Waveform', () => {
  it('renders the requested number of bars', () => {
    const { container } = render(<Waveform bars={4} />);
    expect(container.querySelectorAll('span').length).toBe(4);
  });

  it('applies the pulse animation class only when active', () => {
    const { container } = render(<Waveform bars={3} active />);
    const bars = container.querySelectorAll('span');
    bars.forEach((bar) => expect(bar.className).toContain('animate-pulseWave'));
  });
});
