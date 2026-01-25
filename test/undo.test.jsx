import { screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';


describe('undo/redo flow', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds a student then undoes and redoes using keyboard shortcuts', async () => {
    const user = userEvent.setup();

    // Ensure a #root exists because the app tries to write an error message to it if ReactDOM missing
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);

    // Import NotenManager after root exists (dynamic import to handle ES module)
    await act(async () => {
      await import('../src/app.jsx');
    });

    // Wait for the input to show up (app mounts itself on #root)
    const nameInput = await screen.findByTestId('new-student-input');
    const addButton = await screen.findByTestId('add-student-button');

    await user.type(nameInput, 'Olga');
    await user.click(addButton);

    // Student should be visible
    expect(await screen.findByText('Olga')).toBeTruthy();

    // Undo (Ctrl+Z)
    await user.keyboard('{Control>}z{/Control}');

    await waitFor(() => {
      expect(screen.queryByText('Olga')).toBeNull();
    });

    // Redo (Ctrl+Y)
    await user.keyboard('{Control>}y{/Control}');

    await waitFor(() => {
      expect(screen.getByText('Olga')).toBeTruthy();
    });
  });
});