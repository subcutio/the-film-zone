// Environment configuration
// Replace these with your actual API keys

export const ENV = {
  // TMDB API Configuration
  // ⚠️ IMPORTANT: Replace with your actual API key from https://www.themoviedb.org/settings/api
  TMDB_API_KEY: 'f97a4f730de47874228fa3f50fb014c0',
  TMDB_ACCESS_TOKEN: 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJmOTdhNGY3MzBkZTQ3ODc0MjI4ZmEzZjUwZmIwMTRjMCIsIm5iZiI6MTc1MTMxMzMyMy41OTksInN1YiI6IjY4NjJlYmFiOGQ5NDc2NzZlNTA4MDlhMyIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.K7_a7U_AG_4A7WyEd3pZ2Vhs3pgeCAJUncm8SfD4E94',
  
  // App Configuration
  APP_NAME: 'MovieTwitter',
  APP_VERSION: '1.0.0',
  
  // API Base URLs
  TMDB_BASE_URL: 'https://api.themoviedb.org/3',
  TMDB_IMAGE_BASE_URL: 'https://image.tmdb.org/t/p',
  
  // Feature Flags
  ENABLE_REAL_API: true, // Set to false to use mock data
  ENABLE_CACHING: true,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes in milliseconds
};

// Helper function to validate environment
export const validateEnvironment = () => {
  const requiredKeys = ['TMDB_API_KEY'];
  const missingKeys = requiredKeys.filter(key => !ENV[key as keyof typeof ENV]);
  
  if (missingKeys.length > 0) {
    console.warn(`Missing required environment variables: ${missingKeys.join(', ')}`);
    console.warn('Please update src/config/env.ts with your API keys');
    return false;
  }
  
  return true;
};

export default ENV; 