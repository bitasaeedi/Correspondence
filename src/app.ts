import { history } from '@umijs/max';
import { createElement, useEffect, useState, type ReactNode } from 'react';
import './app.less';
import menuLogo from './assets/images/brand icon.png';
import AppHeader from './components/AppHeader';

const getAppLocale = () => {
  if (typeof window === 'undefined') {
    return 'ar-SA';
  }

  return window.localStorage.getItem('umi_locale') || 'ar-SA';
};
const getAppDirection = () => (getAppLocale().startsWith('ar') ? 'rtl' : 'ltr');

const applyDocumentDirection = () => {
  const nextDirection = getAppDirection();

  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('dir', nextDirection);
    document.documentElement.setAttribute('lang', getAppLocale());
  }

  return nextDirection;
};

applyDocumentDirection();

const DirectionShell = ({ children }: { children: ReactNode }) => {
  const [direction, setDirection] = useState(getAppDirection);

  useEffect(() => {
    const syncDirection = () => {
      const nextDirection = applyDocumentDirection();
      setDirection(nextDirection);
    };

    syncDirection();
    window.addEventListener('languagechange', syncDirection);
    return () => window.removeEventListener('languagechange', syncDirection);
  }, []);

  return createElement(
    'div',
    {
      className: 'app-direction-shell',
      dir: direction,
    },
    children,
  );
};
export async function getInitialState(): Promise<{
  currentUser?: { name: string };
}> {
  const userStr = localStorage.getItem('currentUser');
  let currentUser: { name: string } | undefined = undefined;
  try {
    if (userStr) {
      currentUser = JSON.parse(userStr);
    }
  } catch (e) {
    currentUser = undefined;
  }
  return { currentUser };
}

export const layout = ({ initialState }: any) => {
  const getCurrentUserFromStorage = () => {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      return undefined;
    }

    try {
      return JSON.parse(userStr);
    } catch (e) {
      return undefined;
    }
  };

  return {
    logo: createElement('img', {
      src: menuLogo,
      alt: 'logo',
      style: {
        width: 40,
        height: 40,
        objectFit: 'contain',
      },
    }),
    menu: {
      locale: true,
    },
    onPageChange: () => {
      const { location } = history;
      const currentUser =
        initialState?.currentUser ?? getCurrentUserFromStorage();
      if (!currentUser && location.pathname !== '/login') {
        history.push('/login');
      }
    },
    childrenRender: (dom: ReactNode) =>
      createElement(DirectionShell, null, [
        createElement(AppHeader, { key: 'app-header' }),
        createElement(
          'div',
          { key: 'app-content', className: 'app-page-content' },
          dom,
        ),
      ]),
    token: {
      sider: {
        colorMenuBackground: '#041D44',
        colorTextMenu: '#ffffff',
        colorTextMenuSecondary: '#d8e8ff',
        colorTextMenuSelected: '#ffffff',
        colorBgMenuItemSelected: '#2559B8',
        colorBgMenuItemHover: '#164b8f',
        colorTextMenuItemHover: '#ffffff',
      },
    },
    // simple logout helper so layouts or header actions can call it
    logout: async () => {
      localStorage.removeItem('currentUser');
      history.push('/login');
    },
  };
};
