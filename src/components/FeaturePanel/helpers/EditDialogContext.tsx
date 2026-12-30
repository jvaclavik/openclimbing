import React, { createContext, useContext, useEffect, useState } from 'react';
import Router from 'next/router';
import { Setter } from '../../../types';
import { hasLoginDraft } from '../../../services/osm/auth/loginDrafts';
import { consumeEditDialogResume } from '../../../services/wikimedia/auth/oauthFlow';

type Tag = string;

type EditDialogType = {
  opened: boolean;
  focusTag: boolean | Tag;
  open: () => void;
  close: () => void;
  openWithTag: (tag: Tag) => void;
  redirectOnClose: string | undefined;
  setRedirectOnClose: Setter<string | undefined>;
};

const EditDialogContext = createContext<EditDialogType>(undefined);

// lives in App.tsx because the context is needed in SSR
export const EditDialogProvider = ({ children }) => {
  const [opened, setOpened] = useState<boolean | Tag>(false);
  const [redirectOnClose, setRedirectOnClose] = useState<string | undefined>();

  // The server always renders the dialog closed, so open it after hydration:
  // by the `/edit` URL, after OSM login, or (standalone PWA) after Wikimedia
  // OAuth redirect / photo-picker process kill
  useEffect(() => {
    const isResumed = consumeEditDialogResume(); // always consume the flag
    const isEditUrl = Router.query.all?.[2] === 'edit';
    if (isResumed || isEditUrl || hasLoginDraft('editDialog')) {
      setOpened(true);
    }
  }, []);

  const close = () => {
    if (redirectOnClose) {
      Router.replace('/').then(() => {
        Router.replace(redirectOnClose); // to reload the panel, we need two redirects, see https://github.com/zbycz/osmapp/pull/685
      });
    }
    setOpened(false);
    setRedirectOnClose(undefined);
  };

  const value: EditDialogType = {
    opened: !!opened,
    focusTag: opened,
    open: () => setOpened(true),
    openWithTag: (tag: Tag) => setOpened(tag),
    close,
    redirectOnClose,
    setRedirectOnClose,
  };

  return (
    <EditDialogContext.Provider value={value}>
      {children}
    </EditDialogContext.Provider>
  );
};

export const useEditDialogContext = () => useContext(EditDialogContext);
