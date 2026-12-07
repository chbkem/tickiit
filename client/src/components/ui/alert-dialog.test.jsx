import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AlertDialogProvider, useAlertDialog } from './alert-dialog';

const Harness = ({ onResolve }) => {
  const confirm = useAlertDialog();
  return (
    <button
      type="button"
      onClick={async () => {
        const result = await confirm({
          title: 'Delete this ticket?',
          description: 'This action cannot be undone.',
          confirmLabel: 'Delete ticket',
          confirmVariant: 'destructive',
        });
        onResolve(result);
      }}
    >
      Ask
    </button>
  );
};

const openDialog = () => {
  const onResolve = jest.fn();
  render(
    <AlertDialogProvider>
      <Harness onResolve={onResolve} />
    </AlertDialogProvider>
  );
  const trigger = screen.getByRole('button', { name: 'Ask' });
  trigger.focus();
  fireEvent.click(trigger);
  return onResolve;
};

describe('AlertDialog', () => {
  it('shows the message and resolves true when confirmed', async () => {
    const onResolve = openDialog();

    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('Delete this ticket?');
    expect(dialog).toHaveTextContent('This action cannot be undone.');

    fireEvent.click(screen.getByRole('button', { name: 'Delete ticket' }));

    await waitFor(() => expect(onResolve).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('resolves false when cancelled', async () => {
    const onResolve = openDialog();

    await screen.findByRole('alertdialog');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(onResolve).toHaveBeenCalledWith(false));
  });

  it('resolves false when dismissed with Escape', async () => {
    const onResolve = openDialog();

    await screen.findByRole('alertdialog');
    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(onResolve).toHaveBeenCalledWith(false));
  });

  it('moves focus to the safe action and restores it on close', async () => {
    const onResolve = openDialog();
    const trigger = screen.getByRole('button', { name: 'Ask' });

    await screen.findByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(onResolve).toHaveBeenCalledWith(false));
    expect(trigger).toHaveFocus();
  });
});
