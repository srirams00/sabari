import { useCallback, useEffect, useState } from 'react';
import { categoryService } from '../services/categoryService';
import { freelancerService } from '../services/freelancerService';
import { DataContext } from './contexts';

export function DataProvider({ children }) {
  const [version, setVersion] = useState(0);
  const [categories, setCategories] = useState([]);
  const [publicFreelancers, setPublicFreelancers] = useState([]);
  const [totalPublicFreelancers, setTotalPublicFreelancers] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      categoryService.getAllWithCounts(),
      freelancerService.getPublicList({ page: 1, limit: 100 }),
    ])
      .then(([cats, publicResp]) => {
        if (!active) return;
        setCategories(cats || []);
        setPublicFreelancers(publicResp?.items || []);
        setTotalPublicFreelancers(publicResp?.pagination?.total || 0);
      })
      .catch(() => {
        // Keep existing state if transient network issue occurs
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [version]);

  const refreshData = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  return (
    <DataContext.Provider
      value={{
        version,
        dataLoading,
        refreshData,
        categories,
        publicFreelancers,
        totalPublicFreelancers,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
