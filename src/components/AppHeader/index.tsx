import {
  DownOutlined,
  EditOutlined,
  GlobalOutlined,
  LogoutOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { getLocale, setLocale, useIntl } from '@umijs/max';
import { Button, Dropdown ,Grid } from 'antd';
import React from 'react';
import './index.less';
const { useBreakpoint } = Grid;

const AppHeader: React.FC = () => {
  const screens = useBreakpoint();
  const { formatMessage } = useIntl();
  const locale = getLocale();
  const isRtl = locale.startsWith('ar');
  const t = (id: string) => formatMessage({ id });

  const user = React.useMemo(() => {
    const currentUser = localStorage.getItem('currentUser');

    if (!currentUser) {
      return {
        email: 'admin@system.local',
      };
    }

    try {
      JSON.parse(currentUser);
      return {
        email: 'admin@system.local',
      };
    } catch (e) {
      return {
        email: 'admin@system.local',
      };
    }
  }, []);

  const handleLanguageToggle = () => {
    setLocale(isRtl ? 'en-US' : 'ar-SA', false);
  };

  const dropdownContent = (
    <div className="app-header-profile-card">
      <div className="app-header-profile-card__top">
        <div className="app-header-profile-card__identity">
          <div className="app-header-profile-card__name">
            {t('common.super-admin')}{' '}
            <span>({t('common.super-admin-role')})</span>
          </div>
          <div className="app-header-profile-card__email">{user.email}</div>
        </div>
      </div>

      <div className="app-header-profile-card__tag">
        <span>{t('common.system-manager')}</span>
        <span className="app-header-profile-card__tag-muted">
          {t('common.full-permissions')}
        </span>
      </div>

      <div className="app-header-profile-card__action">
        <EditOutlined />
        <span>{t('common.change-password')}</span>
      </div>

      <div className="app-header-profile-card__logout">
        <LogoutOutlined />
        <span>{t('common.logout')}</span>
      </div>
    </div>
  );

  return (
    <div className="app-header-shell">
      <div className="app-header-bar">
        <div className="app-header-right">
          <SearchOutlined />
          <div>
      {screens.md
        ? t('common.search')
        : t('common.mobile.search')}
    </div>
        </div>

        <div className="app-header-left">
          <div className="app-header-actions">
            <Button
              className="app-header-btn app-header-btn--secondary"
              icon={<PlusOutlined />}
            >
              {t('common.new-letter')}
            </Button>
            <Button
              className="app-header-btn app-header-btn--success"
              icon={<PlusOutlined />}
            >
              {t('common.new-request')}
            </Button>
            <Button
              className="app-header-btn app-header-btn--muted language-btn"
              icon={<GlobalOutlined />}
              onClick={handleLanguageToggle}
            >
              {t('common.arabic')}
            </Button>
          </div>
          <Dropdown
            trigger={['click']}
            placement={isRtl ? 'bottomLeft' : 'bottomRight'}
            dropdownRender={() => dropdownContent}
            overlayClassName="app-header-dropdown"
            arrow={false}
          >
            <div className="app-header-user-trigger">
              <span className="app-header-user-trigger__avatar">
                {t('common.system-manager').slice(0, 2)}
              </span>
              <span className="app-header-user-trigger__text">
                <span className="app-header-user-trigger__title">
                  {t('common.super-admin')}{' '}
                  <span>({t('common.super-admin-role')})</span>
                </span>
                <span className="app-header-user-trigger__sub">
                  {t('common.top-management')}
                </span>
              </span>
              <DownOutlined className="app-header-user-trigger__icon" />
            </div>
          </Dropdown>
        </div>
      </div>
    </div>
  );
};

export default AppHeader;
