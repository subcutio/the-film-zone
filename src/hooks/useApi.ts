import { useState, useEffect, useCallback } from 'react';
import { ENV } from '../config/env';

interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface ApiResponse<T> {
  movies?: T[];
  people?: T[];
  totalPages?: number;
  totalResults?: number;
  [key: string]: any; // Allow other properties
}

export const useApi = <T>(
  apiCall: () => Promise<ApiResponse<T>>,
  dependencies: any[] = [],
  enableCache: boolean = ENV.ENABLE_CACHING
) => {
  const [state, setState] = useState<ApiState<ApiResponse<T>>>({
    data: null,
    loading: true,
    error: null,
  });

  const execute = useCallback(async () => {
    if (!ENV.ENABLE_REAL_API) {
      setState({ data: null, loading: false, error: 'API disabled - using mock data' });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await apiCall();
      setState({
        data: response,
        loading: false,
        error: null,
      });
    } catch (error) {
      console.error('API call failed:', error);
      setState({
        data: null,
        loading: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      });
    }
  }, [apiCall]);

  useEffect(() => {
    execute();
  }, dependencies);

  const refetch = useCallback(async () => {
    return execute();
  }, [execute]);

  return {
    ...state,
    refetch,
  };
};

// Specific hooks for different API calls
export const useSearchMovies = (query: string, page: number = 1) => {
  const { searchMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => searchMovies(query, page),
    [query, page]
  );
};

export const useSearchPeople = (query: string, page: number = 1) => {
  const { searchPeople } = require('../services/tmdbApi');
  
  return useApi(
    () => searchPeople(query, page),
    [query, page]
  );
};

export const useSearchTVShows = (query: string, page: number = 1) => {
  const { searchTVShows } = require('../services/tmdbApi');
  
  return useApi(
    () => searchTVShows(query, page),
    [query, page]
  );
};

export const useSearchSuggestions = (query: string) => {
  const { getSearchSuggestions } = require('../services/tmdbApi');
  
  return useApi(
    () => getSearchSuggestions(query),
    [query]
  );
};

export const useTrendingMovies = (timeWindow: 'day' | 'week' = 'week', page: number = 1) => {
  const { getTrendingMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => getTrendingMovies(timeWindow, page),
    [timeWindow, page]
  );
};

export const useMovieDetails = (movieId: string) => {
  const { getMovieDetails } = require('../services/tmdbApi');
  
  return useApi(
    () => getMovieDetails(movieId),
    [movieId]
  );
};

export const usePopularMovies = (page: number = 1) => {
  const { getPopularMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => getPopularMovies(page),
    [page]
  );
};

export const useTopRatedMovies = (page: number = 1) => {
  const { getTopRatedMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => getTopRatedMovies(page),
    [page]
  );
};

export const useUpcomingMovies = (page: number = 1) => {
  const { getUpcomingMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => getUpcomingMovies(page),
    [page]
  );
}; 

export const useTVShowDetails = (tvShowId: string) => {
  const { getTVShowDetails } = require('../services/tmdbApi');
  return useApi(
    () => getTVShowDetails(tvShowId),
    [tvShowId]
  );
};

// Discover API hooks
export const useDiscoverMovies = (filters: any = {}, page: number = 1) => {
  const { discoverMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => discoverMovies({ ...filters, page }),
    [JSON.stringify(filters), page]
  );
};

export const useDiscoverTVShows = (filters: any = {}, page: number = 1) => {
  const { discoverTVShows } = require('../services/tmdbApi');
  
  return useApi(
    () => discoverTVShows({ ...filters, page }),
    [JSON.stringify(filters), page]
  );
};

export const usePopularGenres = () => {
  const { getPopularGenres } = require('../services/tmdbApi');
  
  return useApi(
    () => getPopularGenres(),
    []
  );
};

export const usePopularKeywords = () => {
  const { getPopularKeywords } = require('../services/tmdbApi');
  
  return useApi(
    () => getPopularKeywords(),
    []
  );
}; 

// Curated category hooks for discover tab
export const useHiddenGems = (page: number = 1) => {
  const { getHiddenGems } = require('../services/tmdbApi');
  
  return useApi(
    () => getHiddenGems(page),
    [page]
  );
};

export const useClassicCinema = (page: number = 1) => {
  const { getClassicCinema } = require('../services/tmdbApi');
  
  return useApi(
    () => getClassicCinema(page),
    [page]
  );
};

export const useInternationalFilms = (page: number = 1) => {
  const { getInternationalFilms } = require('../services/tmdbApi');
  
  return useApi(
    () => getInternationalFilms(page),
    [page]
  );
};

export const useIndieFavorites = (page: number = 1) => {
  const { getIndieFavorites } = require('../services/tmdbApi');
  
  return useApi(
    () => getIndieFavorites(page),
    [page]
  );
};

export const useCultClassics = (page: number = 1) => {
  const { getCultClassics } = require('../services/tmdbApi');
  
  return useApi(
    () => getCultClassics(page),
    [page]
  );
};

export const useAwardWinners = (page: number = 1) => {
  const { getAwardWinners } = require('../services/tmdbApi');
  
  return useApi(
    () => getAwardWinners(page),
    [page]
  );
};

export const useFeelGoodMovies = (page: number = 1) => {
  const { getFeelGoodMovies } = require('../services/tmdbApi');
  
  return useApi(
    () => getFeelGoodMovies(page),
    [page]
  );
}; 