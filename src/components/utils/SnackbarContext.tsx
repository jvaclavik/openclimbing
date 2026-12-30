import CloseIcon from '@mui/icons-material/Close';
import { Alert, AlertProps, IconButton, Snackbar } from '@mui/material';
import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
} from 'react';
import { t } from '../../services/intl';
import { SwipeDownToClose } from './SwipeDownToClose';

type Severity = 'success' | 'info' | 'warning' | 'error' | undefined;
export type ShowToast = (
  message: string | React.ReactNode,
  severity?: Severity,
  action?: AlertProps['action'],
) => void;
export type SnackbarContextType = {
  showToast: ShowToast;
};

const SnackbarContext = createContext<SnackbarContextType>({
  showToast: () => undefined,
});

export const useSnackbar = () => useContext(SnackbarContext);

type Props = {
  initialToast?: {
    message: string | React.ReactNode;
    severity?: Severity;
    action?: AlertProps['action'];
  };
};

// TODO maybe allow more messages ?
// TODO maybe similar code is already in Mui?  but useSnackbar is configuration only
export const SnackbarProvider: React.FC<Props> = ({
  children,
  initialToast,
}) => {
  const [open, setOpen] = useState(!!initialToast);
  const [toastId, setToastId] = useState(0);
  const [message, setMessage] = useState<React.ReactNode>(
    initialToast?.message ?? '',
  );
  const [severity, setSeverity] = useState<Severity>(initialToast?.severity);
  const [action, setAction] = useState<AlertProps['action'] | undefined>(
    initialToast?.action,
  );

  useEffect(() => {
    if (initialToast) {
      setMessage(initialToast.message);
      setSeverity(initialToast.severity);
      setOpen(true);
    }
  }, [initialToast]);

  const close = () => setOpen(false);

  const value: SnackbarContextType = useMemo(
    () => ({
      showToast: (
        message: React.ReactNode,
        severity?: Severity,
        action?: AlertProps['action'],
      ) => {
        setMessage(message);
        setSeverity(severity);
        setOpen(true);
        setAction(action);
        setToastId((id) => id + 1);
      },
    }),
    [],
  );

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <Snackbar
        key={toastId} // a new toast gets its full time and position
        open={open}
        autoHideDuration={10000}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        onClose={(_event, reason) => {
          if (reason !== 'clickaway') close();
        }}
      >
        <div>
          <SwipeDownToClose onClose={close}>
            <Alert
              severity={severity}
              variant="filled"
              // Alert has its own cross only when there is no action
              action={
                <>
                  {action}
                  <IconButton
                    size="small"
                    color="inherit"
                    aria-label={t('uploaddialog.close')}
                    onClick={close}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </>
              }
            >
              {message}
            </Alert>
          </SwipeDownToClose>
        </div>
      </Snackbar>
    </SnackbarContext.Provider>
  );
};
