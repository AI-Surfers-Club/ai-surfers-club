'use server';

import { revalidatePath } from 'next/cache';
import { currentUser } from '@/lib/auth/session';
import { getStore } from '@/lib/store';
import type { Filter } from '@/lib/store/types';

export type FilterRow = Filter & { usage: number };
export type FilterResult = { ok: true; filters: FilterRow[] } | { ok: false; error: string };

/** 모든 필터 동작은 서버에서 관리자인지 다시 확인한다 */
async function requireAdmin(): Promise<string | null> {
  const user = await currentUser();
  return user.state === 'member' && user.admin ? null : '관리자만 필터를 관리할 수 있어요';
}

async function rows(): Promise<FilterRow[]> {
  const store = getStore();
  const filters = await store.listFilters();
  return Promise.all(filters.map(async (f) => ({ ...f, usage: await store.filterUsage(f.id) })));
}

async function done(): Promise<FilterResult> {
  revalidatePath('/', 'layout');
  return { ok: true, filters: await rows() };
}

const clean = (name: string) => name.trim().replace(/\s+/g, ' ');

export async function listFilterRows(): Promise<FilterResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  return { ok: true, filters: await rows() };
}

export async function addFilterAction(name: string): Promise<FilterResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  const n = clean(name);
  if (!n) return { ok: false, error: '필터 이름을 입력해주세요' };
  if ((await getStore().listFilters()).some((f) => f.name === n)) return { ok: false, error: '이미 있는 필터 이름입니다' };
  try {
    await getStore().addFilter(n);
  } catch {
    return { ok: false, error: '저장하지 못했습니다. 다시 시도해주세요.' };
  }
  return done();
}

export async function renameFilterAction(id: string, name: string): Promise<FilterResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  const n = clean(name);
  if (!n) return { ok: false, error: '필터 이름을 입력해주세요' };
  if ((await getStore().listFilters()).some((f) => f.name === n && f.id !== id)) return { ok: false, error: '이미 있는 필터 이름입니다' };
  try {
    await getStore().renameFilter(id, n);
  } catch {
    return { ok: false, error: '저장하지 못했습니다. 다시 시도해주세요.' };
  }
  return done();
}

export async function deleteFilterAction(id: string): Promise<FilterResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  try {
    await getStore().deleteFilter(id);
  } catch {
    return { ok: false, error: '저장하지 못했습니다. 다시 시도해주세요.' };
  }
  return done();
}

/** 필터 순서를 바꾼다. ids 는 화면에 보이는 새 순서 그대로의 모든 필터 id */
export async function reorderFiltersAction(ids: string[]): Promise<FilterResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  try {
    await getStore().reorderFilters(ids);
  } catch {
    return { ok: false, error: '순서를 저장하지 못했습니다. 창을 다시 열어 확인해주세요.' };
  }
  return done();
}

export type ContentItem = { id: string; name: string; tagline: string };
export type ContentResult =
  | { ok: true; inside: ContentItem[]; outside: ContentItem[] }
  | { ok: false; error: string };

async function content(filterId: string): Promise<ContentResult> {
  const store = getStore();
  if (!(await store.listFilters()).some((f) => f.id === filterId)) return { ok: false, error: '필터를 찾을 수 없습니다' };
  const all = await store.listServices({ sort: 'name' });
  const item = (s: (typeof all)[number]): ContentItem => ({ id: s.id, name: s.name, tagline: s.tagline });
  return {
    ok: true,
    inside: all.filter((s) => s.filterIds.includes(filterId)).map(item),
    outside: all.filter((s) => !s.filterIds.includes(filterId)).map(item),
  };
}

/** 필터에 들어 있는 서비스와 넣을 수 있는 서비스 */
export async function listFilterContent(filterId: string): Promise<ContentResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  return content(filterId);
}

/** 서비스를 필터에 넣거나 뺀다 */
export async function setFilterContentAction(filterId: string, serviceId: string, included: boolean): Promise<ContentResult> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  try {
    await getStore().setServiceInFilter(filterId, serviceId, included);
  } catch {
    return { ok: false, error: '저장하지 못했습니다. 다시 시도해주세요.' };
  }
  revalidatePath('/', 'layout');
  return content(filterId);
}
