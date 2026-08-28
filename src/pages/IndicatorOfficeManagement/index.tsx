import { DeleteOutlined, FileAddOutlined, FolderOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Button, Form, Input, Modal, Space, Table, message } from 'antd';
import React, { useEffect, useState } from 'react';
import './index.less';

type IndicatorOfficeRecord = {
  id: string;
  title: string;
  code: string;
  year: number;
};

type IndicatorOfficeFormValues = {
  title: string;
  code: string;
  year: number | string;
};

const STORAGE_KEY = 'correspondence-indicator-office-management';

const defaultOffices: IndicatorOfficeRecord[] = [
  { id: 'office-1', title: 'Planning Office', code: 'A-100', year: 2024 },
  { id: 'office-2', title: 'Performance Office', code: 'A-200', year: 2025 },
  { id: 'office-3', title: 'Quality Office', code: 'A-300', year: 2026 },
];

const getInitialOffices = (): IndicatorOfficeRecord[] => {
  if (typeof window === 'undefined') {
    return defaultOffices;
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as IndicatorOfficeRecord[]) : defaultOffices;
  } catch {
    return defaultOffices;
  }
};

const IndicatorOfficeManagementPage: React.FC = () => {
  const { formatMessage } = useIntl();
  const t = (id: string) => formatMessage({ id });
  const [form] = Form.useForm<IndicatorOfficeFormValues>();
  const [offices, setOffices] = useState<IndicatorOfficeRecord[]>(getInitialOffices);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(offices));
    }
  }, [offices]);

  const openCreateModal = () => {
    setEditingId(null);
    form.resetFields();
    setIsOpen(true);
  };

  const openEditModal = (office: IndicatorOfficeRecord) => {
    setEditingId(office.id);
    form.setFieldsValue({
      title: office.title,
      code: office.code.replace(/^A-/, ''),
      year: office.year,
    });
    setIsOpen(true);
  };

  const handleDelete = (office: IndicatorOfficeRecord) => {
    Modal.confirm({
      title: t('indicatorOffice.confirmDelete.title'),
      content: `${t('indicatorOffice.confirmDelete.description')} ${office.title}?`,
      okText: t('indicatorOffice.delete'),
      cancelText: t('indicatorOffice.cancel'),
      okButtonProps: { danger: true },
      onOk: () => {
        setOffices((currentOffices) =>
          currentOffices.filter((item) => item.id !== office.id),
        );
        message.success(t('indicatorOffice.success.deleted'));
      },
    });
  };

  const handleSubmit = async (values: IndicatorOfficeFormValues) => {
    const title = values.title.trim();
    const numericCode = values.code.trim();
    const yearValue = Number(values.year);

    if (!/^[0-9]+$/.test(numericCode)) {
      message.error(t('indicatorOffice.validation.codeFormat'));
      return;
    }

    if (!Number.isInteger(yearValue) || yearValue < 1900 || yearValue > 2100) {
      message.error(t('indicatorOffice.validation.yearInvalid'));
      return;
    }

    const nextCode = `A-${numericCode}`;
    const duplicateCode = offices.some(
      (office) => office.code === nextCode && office.id !== editingId,
    );

    if (duplicateCode) {
      message.error(t('indicatorOffice.validation.codeExists'));
      return;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        setOffices((currentOffices) =>
          currentOffices.map((office) =>
            office.id === editingId
              ? { ...office, title, code: nextCode, year: yearValue }
              : office,
          ),
        );
        message.success(t('indicatorOffice.success.updated'));
      } else {
        const newOffice: IndicatorOfficeRecord = {
          id: `office-${Date.now()}`,
          title,
          code: nextCode,
          year: yearValue,
        };
        setOffices((currentOffices) => [newOffice, ...currentOffices]);
        message.success(t('indicatorOffice.success.added'));
      }

      form.resetFields();
      setEditingId(null);
      setIsOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: t('indicatorOffice.title'),
      dataIndex: 'title',
      key: 'title',
      sorter: (a: IndicatorOfficeRecord, b: IndicatorOfficeRecord) =>
        a.title.localeCompare(b.title),
    },
    {
      title: t('indicatorOffice.code'),
      dataIndex: 'code',
      key: 'code',
      sorter: (a: IndicatorOfficeRecord, b: IndicatorOfficeRecord) =>
        a.code.localeCompare(b.code),
    },
    {
      title: t('indicatorOffice.year'),
      dataIndex: 'year',
      key: 'year',
      sorter: (a: IndicatorOfficeRecord, b: IndicatorOfficeRecord) =>
        a.year - b.year,
    },
    {
      title: t('indicatorOffice.actions'),
      key: 'action',
      render: (_: unknown, record: IndicatorOfficeRecord) => (
        <Space>
          <Button type="link" onClick={() => openEditModal(record)}>
            {t('indicatorOffice.edit')}
          </Button>
          <Button type="link" danger onClick={() => handleDelete(record)}>
            {t('indicatorOffice.delete')}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <PageContainer
      header={{
        title: t('indicatorOffice.pageTitle'),
      }}
    >
      <div className="indicator-office-page">
        <div className="indicator-office-page__toolbar">
          <Button
            type="primary"
            icon={<FileAddOutlined />}
            onClick={openCreateModal}
          >
            {t('indicatorOffice.addOffice')}
          </Button>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={offices}
          locale={{
            emptyText: t('indicatorOffice.emptyState'),
          }}
          pagination={{ pageSize: 6 }}
          className="indicator-office-page__table"
        />
      </div>

      <Modal
        title={
          editingId
            ? t('indicatorOffice.modal.editTitle')
            : t('indicatorOffice.modal.addTitle')
        }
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
          className="indicator-office-page__form"
        >
          <Form.Item
            name="title"
            label={t('indicatorOffice.title')}
            rules={[
              { required: true, message: t('indicatorOffice.validation.titleRequired') },
              { whitespace: true, message: t('indicatorOffice.validation.titleRequired') },
            ]}
          >
            <Input placeholder={t('indicatorOffice.title')} />
          </Form.Item>

          <Form.Item
            name="code"
            label={t('indicatorOffice.code')}
            rules={[
              { required: true, message: t('indicatorOffice.validation.codeRequired') },
              {
                validator: (_, value) => {
                  if (!value || /^[0-9]+$/.test(String(value).trim())) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(t('indicatorOffice.validation.codeFormat')));
                },
              },
            ]}
          >
            <Input
              placeholder="100"
              addonBefore="A-"
            />
          </Form.Item>

          <Form.Item
            name="year"
            label={t('indicatorOffice.year')}
            rules={[
              { required: true, message: t('indicatorOffice.validation.yearRequired') },
              {
                validator: (_, value) => {
                  const year = Number(value);
                  if (Number.isInteger(year) && year >= 1900 && year <= 2100) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(t('indicatorOffice.validation.yearInvalid')));
                },
              },
            ]}
          >
            <Input placeholder="2025" type="number" />
          </Form.Item>

          <div className="indicator-office-page__form-actions">
            <Space>
              <Button
                onClick={() => {
                  setIsOpen(false);
                  setEditingId(null);
                  form.resetFields();
                }}
              >
                {t('indicatorOffice.cancel')}
              </Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {editingId
                  ? t('indicatorOffice.saveChanges')
                  : t('indicatorOffice.saveOffice')}
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default IndicatorOfficeManagementPage;
