import React, { createContext, useContext, useMemo, useState } from 'react';

type Focus = { key: string; seq: number } | null;

type Value = {
  focus: Focus;
  focusChange: (key: string) => void;
};

const FocusedChangeContext = createContext<Value>({
  focus: null,
  focusChange: () => {},
});

export const FocusedChangeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [focus, setFocus] = useState<Focus>(null);
  const value = useMemo(
    () => ({
      focus,
      focusChange: (key: string) =>
        setFocus((previous) => ({ key, seq: (previous?.seq ?? 0) + 1 })),
    }),
    [focus],
  );
  return (
    <FocusedChangeContext.Provider value={value}>
      {children}
    </FocusedChangeContext.Provider>
  );
};

export const useFocusedChange = () => useContext(FocusedChangeContext);

let lastHandledSeq = 0;
export const takeFocus = (focus: Focus, key: string) => {
  if (!focus || focus.key !== key || focus.seq <= lastHandledSeq) return false;
  lastHandledSeq = focus.seq;
  return true;
};
