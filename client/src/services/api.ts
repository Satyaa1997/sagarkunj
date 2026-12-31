import axios, { AxiosError } from 'axios';
import type { GalleryItem, Meta, PageContent, Settings } from '@/types';

export const http = axios.create({ baseURL: `${import.meta.env.VITE_API_BASE_URL ?? ''}/api`, withCredentials: true, timeout: 20_000 });

let csrf = '';
export const setCsrf = (token: string) => { csrf = token; };
http.interceptors.request.use((config) => {
  if (csrf && config.method !== 'get') config.headers.set('X-CSRF-Token', csrf);
  return config;
});

export interface FieldError { field: string; message: string }
export function readError(error: unknown): { message: string; fields: FieldError[]; status?: number } {
  if (error instanceof AxiosError) {
    const body = error.response?.data as { error?: { message?: string; details?: unknown } } | undefined;
    const details = body?.error?.details;
    return {
      status: error.response?.status,
      message: body?.error?.message ?? 'We could not reach the server. Please check your connection and try again.',
      fields: Array.isArray(details) ? (details.filter((d) => typeof d === 'object') as FieldError[]) : [],
    };
  }
  return { message: 'Something went wrong. Please try again.', fields: [] };
}

export const getData = async <T>(url: string, params?: object): Promise<T> => (await http.get<{ data: T }>(url, { params })).data.data;
export const getList = async <T>(url: string, params?: object): Promise<{ items: T[]; meta: Meta }> => {
  const { data } = await http.get<{ data: T[]; meta: Meta }>(url, { params });
  return { items: data.data, meta: data.meta };
};

export const fetchSettings = () => getData<Settings>('/settings');
export const fetchContent = (page: string) => getData<PageContent>(`/content/${page}`);
export const fetchGallery = (params: object) => getList<GalleryItem>('/gallery', params);
/** Media paths are relative when the API stores files itself. */
export const mediaSrc = (url: string) => (url.startsWith('/uploads') ? `${import.meta.env.VITE_API_BASE_URL ?? ''}${url}` : url);
