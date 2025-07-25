import axios from 'axios';

// JustWatch API configuration
const JUSTWATCH_API_BASE = 'https://api.justwatch.com/content';
const LOCALE = 'en_US';

// Create axios instance for JustWatch API
const justwatchApi = axios.create({
  baseURL: JUSTWATCH_API_BASE,
  timeout: 10000,
});

// Types for streaming data
export interface StreamingProvider {
  id: number;
  name: string;
  icon: string;
  type: 'subscription' | 'rent' | 'buy' | 'free';
}

export interface StreamingAvailability {
  movieId: string;
  providers: StreamingProvider[];
  availableOn: string[];
  rentPrice?: string;
  buyPrice?: string;
}

// Mock streaming data for development (when API is not available)
const mockStreamingData: { [key: string]: StreamingAvailability } = {
  '1': { // The Irishman
    movieId: '1',
    providers: [
      { id: 8, name: 'Netflix', icon: 'netflix', type: 'subscription' },
    ],
    availableOn: ['Netflix'],
  },
  '2': { // Marriage Story
    movieId: '2',
    providers: [
      { id: 8, name: 'Netflix', icon: 'netflix', type: 'subscription' },
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['Netflix', 'Amazon Prime'],
  },
  '3': { // Roma
    movieId: '3',
    providers: [
      { id: 8, name: 'Netflix', icon: 'netflix', type: 'subscription' },
    ],
    availableOn: ['Netflix'],
  },
  '4': { // The Shawshank Redemption
    movieId: '4',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '5': { // The Godfather
    movieId: '5',
    providers: [
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['HBO Max', 'Amazon Prime'],
  },
  '6': { // Fight Club
    movieId: '6',
    providers: [
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['HBO Max'],
  },
  '7': { // Parasite
    movieId: '7',
    providers: [
      { id: 8, name: 'Netflix', icon: 'netflix', type: 'subscription' },
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['Netflix', 'Amazon Prime'],
  },
  '8': { // Moonlight
    movieId: '8',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '9': { // La La Land
    movieId: '9',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '10': { // The Fall
    movieId: '10',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime'],
  },
  '11': { // Moon
    movieId: '11',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '12': { // The Man from Earth
    movieId: '12',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime'],
  },
  '13': { // Blade Runner 2049
    movieId: '13',
    providers: [
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
    ],
    availableOn: ['HBO Max', 'Amazon Prime'],
  },
  '14': { // Arrival
    movieId: '14',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '15': { // Ex Machina
    movieId: '15',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '16': { // Eternal Sunshine
    movieId: '16',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '17': { // Her
    movieId: '17',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
  '18': { // Lost in Translation
    movieId: '18',
    providers: [
      { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      { id: 15, name: 'HBO Max', icon: 'hbo', type: 'subscription' },
    ],
    availableOn: ['Amazon Prime', 'HBO Max'],
  },
};

// Get streaming availability for a movie
export const getStreamingAvailability = async (movieId: string, movieTitle?: string): Promise<StreamingAvailability | null> => {
  try {
    // For now, use mock data since JustWatch API requires authentication
    // In production, you would make a real API call here
    
    // Check if we have mock data for this movie
    if (mockStreamingData[movieId]) {
      return mockStreamingData[movieId];
    }

    // If no mock data, return a default response
    return {
      movieId,
      providers: [
        { id: 2, name: 'Amazon Prime', icon: 'prime', type: 'subscription' },
      ],
      availableOn: ['Amazon Prime'],
    };

    // TODO: Implement real JustWatch API call
    // const response = await justwatchApi.get(`/titles/${LOCALE}/popular`, {
    //   params: {
    //     query: movieTitle,
    //     content_types: ['movie'],
    //   },
    // });
    
    // Process the response and return streaming data
    // return processJustWatchResponse(response.data, movieId);

  } catch (error) {
    console.error('Error fetching streaming availability:', error);
    
    // Return default data on error
    return {
      movieId,
      providers: [],
      availableOn: [],
    };
  }
};

// Get streaming availability for multiple movies
export const getBulkStreamingAvailability = async (movieIds: string[]): Promise<{ [key: string]: StreamingAvailability }> => {
  const results: { [key: string]: StreamingAvailability } = {};
  
  for (const movieId of movieIds) {
    const availability = await getStreamingAvailability(movieId);
    if (availability) {
      results[movieId] = availability;
    }
  }
  
  return results;
};

// Helper function to get provider icon
export const getProviderIcon = (providerName: string): string => {
  const iconMap: { [key: string]: string } = {
    'Netflix': '🎬',
    'Amazon Prime': '📦',
    'HBO Max': '🏆',
    'Disney+': '🏰',
    'Hulu': '🟢',
    'Apple TV+': '🍎',
    'Peacock': '🦚',
    'Paramount+': '🔷',
    'Showtime': '🎭',
    'Starz': '⭐',
  };
  
  return iconMap[providerName] || '📺';
};

// Helper function to format streaming info for display
export const formatStreamingInfo = (availability: StreamingAvailability): string => {
  if (!availability.providers.length) {
    return 'Not available for streaming';
  }
  
  const providerNames = availability.providers.map(p => p.name);
  return `Available on ${providerNames.join(', ')}`;
}; 