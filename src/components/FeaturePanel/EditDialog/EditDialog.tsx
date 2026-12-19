import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useEditDialogContext } from '../helpers/EditDialogContext';
import { useEditDialogFeature } from './utils';
import { EditContextProvider } from './context/EditContext';
import { getReactKey } from '../../../services/helpers';

import { EditDialogLoadingOverlay } from './EditDialogLoading';

const loadEditDialogBody = () =>
  import('./EditDialogBody').then((m) => m.EditDialogBody);

// The chunk can take a while (slow network, dev compile) – without a loading
// state a click on Edit looked like it did nothing.
const EditDialogBody = dynamic(loadEditDialogBody, {
  ssr: false,
  loading: () => <EditDialogLoadingOverlay />,
});

// fetch the chunk once the panel is idle, so Edit usually opens instantly
const usePreloadEditDialog = () => {
  useEffect(() => {
    const preload = () => {
      loadEditDialogBody().catch(() => {}); // a failed preload retries on open
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timeout = setTimeout(preload, 2000);
    return () => clearTimeout(timeout);
  }, []);
};

export const EditDialog = () => {
  const { opened } = useEditDialogContext();
  const { feature } = useEditDialogFeature();
  usePreloadEditDialog();

  return (
    <EditContextProvider key={getReactKey(feature)}>
      {opened && <EditDialogBody />}
    </EditContextProvider>
  );
};
