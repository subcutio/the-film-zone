// Admin-Controlled Discover Categories Configuration
// Edit this file to manage all content on the Discover tab

export interface DiscoverCategory {
  id: string;
  title: string;
  description?: string;
  type: 'curated' | 'genre' | 'theme' | 'collection';
  layout: 'horizontal' | 'grid' | 'hero' | 'masonry';
  movieIds: string[]; // TMDB movie IDs for curated lists
  genreId?: number; // TMDB genre ID for genre-based lists
  filters?: {
    voteAverageMin?: number;
    voteCountMin?: number;
    releaseDateMin?: string;
    releaseDateMax?: string;
    sortBy?: string;
  };
  maxMovies?: number;
  priority: number; // Order of display (lower = higher priority)
  isActive: boolean;
}

export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  // Staff Picks - Curated by admins
  {
    id: 'staff-picks',
    title: 'Staff Picks',
    description: 'Our team\'s favorite international films',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '615457', // Nobody
      '98',     // Gladiator
      '25237',  // Come and See
      '426',    // Vertigo
      '666',    // Central Station
      '693134'  // Dune Part Two
    ],
    priority: 1,
    isActive: true
  },

  // Horror Masterpieces - Terrifying cinema excellence
  {
    id: 'horror-masterpieces',
    title: 'Horror Masterpieces',
    description: 'Exceptional horror films from around the world',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '419430',  // Get Out
      '726139',  // Project Silence
      '1232827', // The Girl with the Needle
      '138843',  // The Conjuring
      '13310',   // Let the Right One In
      '426063'   // Nosferatu
    ],
    priority: 2,
    isActive: true
  },

  // Mind-Bending Films - Psychological thrillers and mysteries
  {
    id: 'mind-bending-films',
    title: 'Mind-Bending Films',
    description: 'Films that challenge reality and perception',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '1124',   // The Prestige
      '63',     // 12 Monkeys
      '11324',  // Shutter Island
      '146233', // Prisoners
      '44214',  // Black Swan
      '210577'  // Gone Girl
    ],
    priority: 3,
    isActive: true
  },

  // Movies About Loneliness - Films exploring isolation
  {
    id: 'custom-block',
    title: 'Movies About Loneliness',
    description: 'Films exploring themes of loneliness and isolation',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '334541', // Manchester by the Sea
      '86829',  // Inside Llewyn Davis
      '153',    // Lost in Translation
      '76025',  // Shame
      '5915',   // Into the Wild
      '6615'    // Lars and the Real Girl
    ],
    priority: 4,
    isActive: true
  },

  // Our Favorites: Sci-Fi - Science fiction masterpieces
  {
    id: 'our-favorites-sci-fi',
    title: 'Our Favorites: Sci-Fi',
    description: 'Exceptional science fiction films',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '335984', // Blade Runner 2049
      '376865', // High Life
      '670292', // The Creator
      '264660', // Ex Machina
      '9693',   // Children of Men
      '110415'  // Snowpiercer
    ],
    priority: 5,
    isActive: true
  },

  // Best Performances - Outstanding acting showcases
  {
    id: 'best-performances',
    title: 'Best Performances',
    description: 'Films featuring exceptional acting performances',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '7345',   // There Will Be Blood
      '393457', // Fences
      '6977',   // No Country for Old Men
      '16869',  // Inglourious Basterds
      '68722',  // The Master
      '244786'  // Whiplash
    ],
    priority: 6,
    isActive: true
  },

  // Real-Life Stories - Based on true events
  {
    id: 'real-life-stories',
    title: 'Real-Life Stories',
    description: 'Films based on true events and real people',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '466420', // Killers of the Flower Moon
      '308266', // War Dogs
      '37799',  // The Social Network
      '487558', // BlacKkKlansman
      '10360',  // Hunger
      '152532'  // Dallas Buyers Club
    ],
    priority: 7,
    isActive: true
  },

  // Forever Classics - Timeless masterpieces
  {
    id: 'classics',
    title: 'Forever Classics',
    description: 'Timeless films that have stood the test of time',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '769',    // Goodfellas
      '424',    // Schindler's List
      '129',    // Spirited Away
      '240',    // The Godfather
      '12493',  // High and Low
      '423'     // The Pianist
    ],
    priority: 8,
    isActive: true
  },

  // Films To Make You Cry - Emotional masterpieces
  {
    id: 'films-to-make-you-cry',
    title: 'Films To Make You Cry',
    description: 'Emotional films that will bring you to tears',
    type: 'curated',
    layout: 'horizontal',
    movieIds: [
      '15584',  // Dear Zachary
      '497',    // The Green Mile
      '122906', // About Time
      '76826',  // Grave of the Fireflies
      '4960',   // Synecdoche, New York
      '965150'  // Aftersun
    ],
    priority: 9,
    isActive: true
  }
];

// Helper function to get active categories sorted by priority
export const getActiveCategories = (): DiscoverCategory[] => {
  return DISCOVER_CATEGORIES
    .filter(category => category.isActive)
    .sort((a, b) => a.priority - b.priority);
};

// Helper function to get category by ID
export const getCategoryById = (id: string): DiscoverCategory | undefined => {
  return DISCOVER_CATEGORIES.find(category => category.id === id);
};

// Helper function to update category
export const updateCategory = (id: string, updates: Partial<DiscoverCategory>): void => {
  const index = DISCOVER_CATEGORIES.findIndex(category => category.id === id);
  if (index !== -1) {
    DISCOVER_CATEGORIES[index] = { ...DISCOVER_CATEGORIES[index], ...updates };
  }
};

// Helper function to add new category
export const addCategory = (category: DiscoverCategory): void => {
  DISCOVER_CATEGORIES.push(category);
};

// Helper function to remove category
export const removeCategory = (id: string): void => {
  const index = DISCOVER_CATEGORIES.findIndex(category => category.id === id);
  if (index !== -1) {
    DISCOVER_CATEGORIES.splice(index, 1);
  }
};
