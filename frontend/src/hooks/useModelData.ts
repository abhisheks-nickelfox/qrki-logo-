import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '../contexts/AdminContext';
import type { QueryParams } from '../types';

export function useModelList(modelName: string, params?: QueryParams) {
  const { apiClient } = useAdmin();

  return useQuery({
    queryKey: ['models', modelName, 'list', params],
    queryFn: () => apiClient.list(modelName, params),
    enabled: !!modelName,
  });
}

export function useModelShow(modelName: string, id: string | number, params?: QueryParams) {
  const { apiClient } = useAdmin();

  return useQuery({
    queryKey: ['models', modelName, 'show', id, params],
    queryFn: () => apiClient.show(modelName, id, params),
    enabled: !!modelName && !!id,
  });
}

export function useModelCreate(modelName: string) {
  const { apiClient } = useAdmin();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => apiClient.create(modelName, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models', modelName] });
    },
  });
}

export function useModelUpdate(modelName: string, id: string | number) {
  const { apiClient } = useAdmin();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => apiClient.update(modelName, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models', modelName] });
    },
  });
}

export function useModelDelete(modelName: string) {
  const { apiClient } = useAdmin();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => apiClient.delete(modelName, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models', modelName] });
    },
  });
}

export function useModelBulkDelete(modelName: string) {
  const { apiClient } = useAdmin();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: (string | number)[]) => apiClient.bulkDelete(modelName, ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models', modelName] });
    },
  });
}

export function useModelBulkUpdate(modelName: string) {
  const { apiClient } = useAdmin();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ids, data }: { ids: (string | number)[]; data: any }) => 
      apiClient.bulkUpdate(modelName, ids, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models', modelName] });
    },
  });
}
