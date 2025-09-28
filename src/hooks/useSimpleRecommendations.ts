import { useState, useEffect } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { SimpleRecommendationService, SimpleRecommendation } from '../services/simpleRecommendationService';

export const useSimpleRecommendations = () => {
  const { library } = useLibrary();
  const [recommendations, setRecommendations] = useState<SimpleRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRecommendations = async () => {
    console.log('🔄 Hook: Library received:', library.length, 'movies');
    console.log('🔄 Hook: Library details:', library.map(movie => ({ id: movie.id, title: movie.title })));
    
    if (library.length === 0) {
      setRecommendations([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🔄 Loading simple recommendations...');
      const recs = await SimpleRecommendationService.getRecommendations(library);
      setRecommendations(recs);
      console.log('✅ Simple recommendations loaded:', recs.length);
    } catch (err) {
      console.error('❌ Error loading simple recommendations:', err);
      setError('Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  // Load recommendations when library changes
  useEffect(() => {
    loadRecommendations();
  }, [library]);

  return {
    recommendations,
    loading,
    error,
    refreshRecommendations: loadRecommendations
  };
};
