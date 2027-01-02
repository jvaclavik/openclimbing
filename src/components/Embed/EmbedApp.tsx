import React from 'react';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import { css, Global } from '@emotion/react';
import styled from '@emotion/styled';
import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { getLabel } from '../../helpers/featureLabel';
import { GlobalStyle } from '../../helpers/GlobalStyle';
import { lightTheme, UserThemeContext } from '../../helpers/theme';
import { TitleAndMetaTags } from '../../helpers/TitleAndMetaTags';
import { getOsmappLink, withLangPrefix } from '../../services/helpers';
import { intl, t } from '../../services/intl';
import { PROJECT_NAME } from '../../services/project';
import { Feature } from '../../services/types';
import { FeatureProvider } from '../utils/FeatureContext';
import { MapStateProvider, View } from '../utils/MapStateContext';
import { SnackbarProvider } from '../utils/SnackbarContext';
import { UserSettingsProvider } from '../utils/userSettings/UserSettingsContext';
import { EmbedType } from './embedType';

const EmbedMap = dynamic(() => import('./EmbedMap').then((m) => m.EmbedMap), {
  ssr: false,
});
const EmbedTopo = dynamic(
  () => import('./EmbedTopo').then((m) => m.EmbedTopo),
  { ssr: false },
);

// without the Alt+T shortcut and the cookie of UserThemeProvider
const FIXED_LIGHT_THEME: React.ContextType<typeof UserThemeContext> = {
  userTheme: 'light',
  setUserTheme: () => {},
  currentTheme: 'light',
  theme: lightTheme,
};

// let the gestures scroll the host page, the app disables it for itself
const embedGlobalStyle = css`
  html,
  body,
  #__next {
    overscroll-behavior-y: auto;
  }
`;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const Content = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
`;

const Footer = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 10px;
  font-size: 14px;
  border-top: 1px solid ${({ theme }) => theme.palette.divider};
`;

const Name = styled.strong`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const OpenLink = styled.a`
  flex-shrink: 0;
`;

const NotFound = styled.div`
  padding: 16px;
`;

type Props = {
  type: EmbedType;
  feature: Feature | null;
  initialMapView: View;
};

const EmbedLayout = ({ type, feature }: Omit<Props, 'initialMapView'>) => (
  <Container>
    <Content>
      {!feature && <NotFound>{t('url_not_found_toast')}</NotFound>}
      {feature && type === 'map' && <EmbedMap />}
      {feature && type === 'topo' && <EmbedTopo feature={feature} />}
    </Content>
    <Footer>
      <Name>{feature && getLabel(feature)}</Name>
      <OpenLink
        href={withLangPrefix(feature ? getOsmappLink(feature) : '/', intl.lang)}
        target="_blank"
        rel="noopener"
      >
        {t('embed.open', { project: PROJECT_NAME })}
      </OpenLink>
    </Footer>
  </Container>
);

/**
 * Chromeless page for iframes on other websites. Without analytics and
 * cookies, because it runs for visitors of somebody else's website.
 * The light theme matches the topo, which is shared with the PDF export.
 */
export const EmbedApp = ({ type, feature, initialMapView }: Props) => (
  <UserThemeContext.Provider value={FIXED_LIGHT_THEME}>
    <ThemeProvider theme={lightTheme}>
      <CssBaseline />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <SnackbarProvider>
        <UserSettingsProvider isEmbed>
          <FeatureProvider featureFromRouter={feature} cookies={{}}>
            <MapStateProvider initialMapView={initialMapView} isEmbed>
              <EmbedLayout type={type} feature={feature} />
              <TitleAndMetaTags />
            </MapStateProvider>
          </FeatureProvider>
        </UserSettingsProvider>
      </SnackbarProvider>
      <GlobalStyle />
      <Global styles={embedGlobalStyle} />
    </ThemeProvider>
  </UserThemeContext.Provider>
);
