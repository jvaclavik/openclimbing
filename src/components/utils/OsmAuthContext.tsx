import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  loginAndfetchOsmUser,
  osmLogout,
  OsmUser,
  resumeOsmLogin,
} from '../../services/osm/auth/user';
import { clearLoginDrafts } from '../../services/osm/auth/loginDrafts';
import { isOsmLoginPending } from '../../services/osm/auth/loginRedirect';
import { getErrorMessage } from '../../utils';
import { useSnackbar } from './SnackbarContext';
import { OSM_USER_COOKIE } from '../../services/osm/consts';
import { t } from '../../services/intl';

type OsmAuthType = {
  loggedIn: boolean;
  osmUser: string;
  userImage: string;
  loading: boolean;
  handleLogin: () => void;
  handleLoginAsync: () => Promise<OsmUser>;
  handleLogout: () => void;
};

const useOsmUserState = (cookies) => {
  const initialState = cookies[OSM_USER_COOKIE];
  return useState<OsmUser | undefined>(initialState);
};

export const OsmAuthContext = createContext<OsmAuthType>(undefined);

export const OsmAuthProvider = ({ children, cookies }) => {
  const [loading, setLoading] = useState(false);
  const [osmUser, setOsmUser] = useOsmUserState(cookies);

  const { showToast } = useSnackbar();

  const successfulLogin = (user: OsmUser) => {
    setOsmUser(user);
    showToast(t('osm_auth.logged_in_as', { user: user.name }), 'success');
    setLoading(false);
  };

  const showLoginError = (err: unknown) => {
    showToast(
      t('osm_auth.login_failed', { error: getErrorMessage(err) }),
      'error',
    );
  };

  // Finish the login after coming back from the OSM website
  useEffect(() => {
    if (!isOsmLoginPending()) return;
    setLoading(true);
    resumeOsmLogin()
      .then((user) => {
        if (user) successfulLogin(user);
      })
      .catch(showLoginError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser back from the OSM website may revive this page as it was left
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setLoading(false);
      clearLoginDrafts();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const handleLoginAsync = async () => {
    setLoading(true);
    try {
      const user = await loginAndfetchOsmUser();
      successfulLogin(user);
      return user;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };
  const handleLogin = () => {
    handleLoginAsync().catch(showLoginError);
  };
  const handleLogout = () => osmLogout().then(() => setOsmUser(undefined));

  const value: OsmAuthType = {
    loggedIn: !!osmUser,
    osmUser: osmUser?.name || '', // TODO rename
    userImage: osmUser?.imageUrl || '',
    loading,
    handleLogin,
    handleLoginAsync,
    handleLogout,
  };

  return (
    <OsmAuthContext.Provider value={value}>{children}</OsmAuthContext.Provider>
  );
};

export const useOsmAuthContext = () => useContext(OsmAuthContext);
