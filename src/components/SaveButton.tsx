import { keepFocus, useKeyboardBar } from '../useKeyboardBar';

/** The سجّل button. While a points box is focused it floats right above the on-screen keyboard. */
const SaveButton: React.FC<{ disabled?: boolean }> = ({ disabled }) => {
  const kb = useKeyboardBar();
  return (
    <>
      {kb.active && <div className="add-spacer" aria-hidden="true" />}
      <button
        className={`add ${kb.active ? 'floating' : ''}`}
        type="submit"
        disabled={disabled}
        style={kb.active ? { bottom: kb.bottom } : undefined}
        {...(kb.active ? keepFocus : {})}
      >
        سجّل
      </button>
    </>
  );
};

export default SaveButton;
