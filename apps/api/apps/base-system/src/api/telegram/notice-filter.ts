import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { object } from './telegram-input';
import { readIds } from './telegram-policy';

const statusLabels = {
  environment: { NORMAL: '正常', ABNORMAL: '异常', UNMONITORED: '未监控', PENDING: '状态待确认' },
  channel: { ENABLED: '已启用', DISABLED: '不可用', UNKNOWN: '状态未知' },
};
type NoticeKind = keyof typeof statusLabels;
interface NoticeFilter { statuses: string[]; subjectIds: string[] | null }

export function noticeStatusOptions(kind: NoticeKind) {
  return Object.entries(statusLabels[kind]).map(([value, label]) => ({ value, label }));
}

export const syncedNoticeChannels = { sourceVersion: { not: null }, site: { activeSyncId: { not: null } } } satisfies Prisma.EpayChannelWhereInput;

export function parseNoticeFilter(kind: NoticeKind, input: unknown): NoticeFilter | undefined {
  if (input === undefined) return undefined;
  const idsKey = kind === 'channel' ? 'channelIds' : 'environmentIds';
  const body = object(input, ['statuses', idsKey]);
  const statuses = readIds(body.statuses);
  if (statuses.some(status => !Object.hasOwn(statusLabels[kind], status))) throw new BadRequestException('通知状态类型无效');
  return { statuses, subjectIds: body[idsKey] === null ? null : readIds(body[idsKey]) };
}

function filterKeys(kind: NoticeKind) {
  const prefix = 'telegram.notice-filter.' + kind + '.';
  return { prefix, statuses: prefix + 'statuses', selected: prefix + kind + 's', item: prefix + kind + '.' };
}

export async function readNoticeFilter(tx: Pick<Prisma.TransactionClient, 'systemSetting'>, kind: NoticeKind): Promise<NoticeFilter> {
  const keys = filterKeys(kind);
  const rows = await tx.systemSetting.findMany({ where: { key: { startsWith: keys.prefix } }, select: { key: true, value: true } });
  const statuses = rows.find(row => row.key === keys.statuses);
  const subjectIds = rows.some(row => row.key === keys.selected)
    ? rows.filter(row => row.key.startsWith(keys.item)).map(row => row.value)
    : null;
  return { statuses: statuses ? statuses.value.split(',').filter(Boolean) : Object.keys(statusLabels[kind]), subjectIds };
}

export async function saveNoticeFilter(tx: Prisma.TransactionClient, kind: NoticeKind, filter: NoticeFilter) {
  const keys = filterKeys(kind);
  // 系统设置值限长，对象 ID 分行保存，空列表仍保留指定范围标记。
  const data = [{ key: keys.statuses, value: filter.statuses.join(',') }];
  if (filter.subjectIds !== null) {
    data.push({ key: keys.selected, value: 'true' });
    filter.subjectIds.forEach((value, index) => data.push({ key: keys.item + index, value }));
  }
  await tx.systemSetting.deleteMany({ where: { key: { startsWith: keys.prefix } } });
  await tx.systemSetting.createMany({ data });
}

export type { NoticeFilter };
