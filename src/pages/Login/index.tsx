import { history, useModel } from '@umijs/max';
import { Button, Form, Input, Typography, message } from 'antd';
import React from 'react';
import './index.less';

const { Title, Text } = Typography;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const { setInitialState } = useModel('@@initialState');

  const onFinish = (values: any) => {
    const { username, password } = values;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (username === 'admin') {
        const user = { name: 'admin' };
        localStorage.setItem('currentUser', JSON.stringify(user));
        if (setInitialState) {
          setInitialState((s: any) => ({ ...(s || {}), currentUser: user }));
        }
        message.success('Signed in');
        history.push('/');
      } else {
        message.error('Invalid credentials');
      }
    }, 500);
  };

  return (
    <div className="login-page">
      <div className="background-glow">
        <div className="glow glow-blue"></div>
        <div className="glow glow-indigo"></div>
      </div>
      <div className="login-card">
        <div className="logo">CMS</div>

        <div className="heading">
          <Title className="title">بوابة المراسلات الرسمية</Title>
          <Text className="subtitle">SMART CORRESPONDENCE SYSTEM</Text>
        </div>

        <Form className="login-form" layout="vertical" onFinish={onFinish}>
          <Form.Item
            label={<span className="label">USERNAME (ADMIN)</span>}
            name="username"
            rules={[{ required: true }]}
          >
            <Input
              placeholder="اسم المستخدم: admin"
              className="input username-input"
            />
          </Form.Item>

          <Form.Item
            label={<span className="label">PASSWORD</span>}
            name="password"
            rules={[{ required: true }]}
          >
            <Input.Password
              placeholder="أية كلمة مرور..."
              className="input password-input"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="signin-button"
              loading={loading}
              block
            >
              SIGN IN (DEMO MODE)
            </Button>
          </Form.Item>
        </Form>

        <div className="card-footer">
          <div className="dot" />
          <Text className="footer-text">LOCAL MODE - SUPER ADMIN DEFAULT</Text>
        </div>
      </div>

      <div className="page-foot">ENTERPRISE CORRESPONDENCE PLATFORM</div>
    </div>
  );
};

export default LoginPage;
