import { UserAddOutlined, UserOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import {
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useEffect, useMemo, useState } from 'react';
import type { Key } from 'react';
import './index.less';

type UserRole = 'admin' | 'manager' | 'viewer';

type UserRecord = {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
};

type UserFormValues = {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
};

const STORAGE_KEY = 'correspondence-user-management';

const defaultUsers: UserRecord[] = [
  { id: 'USR-1001', firstName: 'Nadia', lastName: 'Al-Harbi', role: 'admin' },
  { id: 'USR-1002', firstName: 'Omar', lastName: 'Rahman', role: 'manager' },
  { id: 'USR-1003', firstName: 'Sara', lastName: 'Khalid', role: 'viewer' },
];

const getInitialUsers = (): UserRecord[] => {
  if (typeof window === 'undefined') {
    return defaultUsers;
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as UserRecord[]) : defaultUsers;
  } catch {
    return defaultUsers;
  }
};

const UserManagementPage: React.FC = () => {
  const { formatMessage } = useIntl();
  const t = (id: string) => formatMessage({ id });
  const [form] = Form.useForm<UserFormValues>();
  const [users, setUsers] = useState<UserRecord[]>(getInitialUsers);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
  }, [users]);

  const roleOptions = useMemo(
    () => [
      { value: 'admin', label: t('userManagement.role.admin') },
      { value: 'manager', label: t('userManagement.role.manager') },
      { value: 'viewer', label: t('userManagement.role.viewer') },
    ],
    [t],
  );

  const openCreateModal = () => {
    setEditingId(null);
    form.resetFields();
    setIsOpen(true);
  };

  const openEditModal = (user: UserRecord) => {
    setEditingId(user.id);
    form.setFieldsValue(user);
    setIsOpen(true);
  };

  const handleSubmit = async (values: UserFormValues) => {
    const trimmedUser = {
      id: values.id.trim(),
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      role: values.role,
    };

    const duplicateId = users.some(
      (user) => user.id.toLowerCase() === trimmedUser.id.toLowerCase() && user.id !== editingId,
    );

    if (duplicateId) {
      message.error(t('userManagement.validation.idExists'));
      return;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        setUsers((currentUsers) =>
          currentUsers.map((user) =>
            user.id === editingId ? { ...user, ...trimmedUser } : user,
          ),
        );
        message.success(t('userManagement.success.updated'));
      } else {
        setUsers((currentUsers) => [
          { ...trimmedUser },
          ...currentUsers,
        ]);
        message.success(t('userManagement.success.added'));
      }

      form.resetFields();
      setEditingId(null);
      setIsOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<UserRecord> = [
    {
      title: t('userManagement.firstName'),
      dataIndex: 'firstName',
      key: 'firstName',
      sorter: (a: UserRecord, b: UserRecord) =>
        a.firstName.localeCompare(b.firstName),
    },
    {
      title: t('userManagement.lastName'),
      dataIndex: 'lastName',
      key: 'lastName',
      sorter: (a: UserRecord, b: UserRecord) =>
        a.lastName.localeCompare(b.lastName),
    },
    {
      title: t('userManagement.id'),
      dataIndex: 'id',
      key: 'id',
      sorter: (a: UserRecord, b: UserRecord) => a.id.localeCompare(b.id),
    },
    {
      title: t('userManagement.role'),
      dataIndex: 'role',
      key: 'role',
      render: (role: UserRole) => {
        const roleMap: Record<UserRole, string> = {
          admin: 'userManagement.role.admin',
          manager: 'userManagement.role.manager',
          viewer: 'userManagement.role.viewer',
        };

        return (
          <Tag color={role === 'admin' ? 'blue' : role === 'manager' ? 'gold' : 'green'}>
            {t(roleMap[role])}
          </Tag>
        );
      },
      filters: [
        { text: t('userManagement.role.admin'), value: 'admin' },
        { text: t('userManagement.role.manager'), value: 'manager' },
        { text: t('userManagement.role.viewer'), value: 'viewer' },
      ],
      onFilter: (value: boolean | Key, record: UserRecord) =>
        record.role === String(value),
    },
    {
      title: t('userManagement.actions'),
      key: 'action',
      render: (_: unknown, record: UserRecord) => (
        <Button type="link" onClick={() => openEditModal(record)}>
          {t('userManagement.editUser')}
        </Button>
      ),
    },
  ];

  return (
    <PageContainer
      header={{
        title: t('userManagement.pageTitle'),
      }}
    >
      <div className="user-management-page">
        <div className="user-management-page__toolbar">
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={openCreateModal}
          >
            {t('userManagement.addUser')}
          </Button>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={users}
          locale={{
            emptyText: t('userManagement.emptyState'),
          }}
          pagination={{ pageSize: 6 }}
          className="user-management-page__table"
        />
      </div>

      <Modal
        title={editingId ? t('userManagement.modal.editTitle') : t('userManagement.modal.addTitle')}
        open={isOpen}
        onCancel={() => {
          setIsOpen(false);
          setEditingId(null);
          form.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark="optional"
          className="user-management-page__form"
        >
          <Form.Item
            name="firstName"
            label={t('userManagement.firstName')}
            rules={[
              { required: true, message: t('userManagement.validation.firstNameRequired') },
              { whitespace: true, message: t('userManagement.validation.firstNameRequired') },
            ]}
          >
            <Input placeholder={t('userManagement.firstName')} />
          </Form.Item>

          <Form.Item
            name="lastName"
            label={t('userManagement.lastName')}
            rules={[
              { required: true, message: t('userManagement.validation.lastNameRequired') },
              { whitespace: true, message: t('userManagement.validation.lastNameRequired') },
            ]}
          >
            <Input placeholder={t('userManagement.lastName')} />
          </Form.Item>

          <Form.Item
            name="id"
            label={t('userManagement.id')}
            rules={[
              { required: true, message: t('userManagement.validation.idRequired') },
              {
                pattern: /^[A-Za-z0-9-]+$/,
                message: t('userManagement.validation.idFormat'),
              },
            ]}
          >
            <Input placeholder="USR-1004" />
          </Form.Item>

          <Form.Item
            name="role"
            label={t('userManagement.role')}
            initialValue="viewer"
            rules={[{ required: true, message: t('userManagement.validation.roleRequired') }]}
          >
            <Select options={roleOptions} />
          </Form.Item>

          <div className="user-management-page__form-actions">
            <Space>
              <Button onClick={() => {
                setIsOpen(false);
                setEditingId(null);
                form.resetFields();
              }}>
                {t('userManagement.cancel')}
              </Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {editingId ? t('userManagement.saveChanges') : t('userManagement.saveUser')}
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default UserManagementPage;
