import { PageContainer } from '@ant-design/pro-components';
import { Access, useAccess } from '@umijs/max';
import { Button } from 'antd';

const AccessPage: React.FC = () => {
  const access = useAccess();
  return (
    <PageContainer
      ghost
      header={{
        title: ' ',
      }}
    >
      <Access accessible={access.canSeeAdmin}>
      <div></div>
      </Access>
    </PageContainer>
  );
};

export default AccessPage;
