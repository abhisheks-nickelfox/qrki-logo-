import { useQuery } from '@tanstack/react-query';
import { useAdmin } from '../contexts/AdminContext';

export function useSchema() {
  const { apiClient } = useAdmin();

  return useQuery({
    queryKey: ['schema'],
    queryFn: () => apiClient.getSchema(),
  });
}
