import { defineConfig } from '@umijs/max';

export default defineConfig({
  antd: {
    configProvider: {
      theme: {
        token: {
          fontFamily: "'Vazirmatn', Tahoma, sans-serif",
        },
      },
    },
  },
  access: {},
  model: {},
  
  initialState: {},
  request: {},
  locale: {
    default: 'ar-SA',
    antd: true,
    baseNavigator: false,
    useLocalStorage: true,
  },
  layout: {
    title: 'Masarsense',
    navTheme: 'realDark',
    siderWidth: 280,
  },
  routes: [
    {
      path: '/login',
      component: './Login',
      layout: false,
    },
    {
      path: '/',
      redirect: '/home',
    },
    {
      name: 'dashboard',
      path: '/home',
      component: './Home',
      icon: 'HomeOutlined',
    },
    {
      name: 'current-transactions',
      path: '/access',
      component: './Home',
      icon: 'FileTextOutlined',
    },
    {
      name: 'documents-correspondence',
      path: '/table',
      component: './Home',
      icon: 'BookOutlined',
    },
    {
      name: 'user',
      path: '/user',
      component: './UserManagement',
      icon: 'UserOutlined',
    },
    {
      name: 'indicator-office',
      path: '/indicator-office',
      component: './IndicatorOfficeManagement',
      icon: 'FolderOutlined',
    },
    {
      name: 'document-scanner',
      path: '/scanner',
      component: './DocumentScanner',
      icon: 'ScanOutlined',
    },
    {
      name: 'new-official-letter',
      path: '/new-letter',
      component: './OfficialLetterWriting',
      icon: 'FileAddOutlined',
    },
    {
      name: 'new-official-request',
      path: '/new-request',
      component: './Home',
      icon: 'FolderAddOutlined',
    },
    {
      name: 'templates',
      path: '/templates',
      component: './Home',
      icon: 'SnippetsOutlined',
    },
    {
      name: 'archive',
      path: '/archive',
      component: './Home',
      icon: 'FolderOpenOutlined',
    },
    {
      name: 'approval-routes',
      path: '/approval-routes',
      component: './Home',
      icon: 'DeploymentUnitOutlined',
    },
    {
      name: 'settings',
      path: '/settings',
      component: './Home',
      icon: 'SettingOutlined',
    },
  ],
  
  npmClient: 'npm',
  utoopack: {},
  chainWebpack(config) {
    config.resolve.fallback.merge({
      fs: false,
      path: false,
      crypto: false,
    });
  },
   https: {
    http2: false,
  },
});
