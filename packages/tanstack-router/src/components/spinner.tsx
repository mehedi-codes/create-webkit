// Small spinner for in-button pending states. The old full-page spinner is
// gone — boot restore uses the layout shimmer, transitions spin in the button.
export const Spinner = () => {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
};
