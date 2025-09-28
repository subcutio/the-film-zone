export interface User {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  verified: boolean;
  followersCount: number;
  followingCount: number;
  bio?: string;
  location?: string;
  website?: string;
  joinDate?: string;
  twitter?: string;
  instagram?: string;
  following?: number;
  followers?: number;
  posts?: number;
  watching?: number;
  watched?: number;
  wantToWatch?: number;
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  poster: string;
  rating: number;
  genre: string[];
  director: string;
  directorId?: string | null;
  runtime: string;
  overview?: string;
  releaseDate?: string; // Release date from TMDB API
  // TV-specific fields (optional)
  seasonNumber?: number;
  episodeNumber?: number;
  note?: string;
  watchedWith?: string;
  ratingValue?: 'loved' | 'liked' | 'disliked';
  watchDate?: Date;
  priority?: 'high' | 'medium' | 'low' | null;
  tags?: string[];
  whenToWatch?: string | null;
  watchWith?: string | null;
  whyWatch?: string[];
}

export interface MoviePost {
  id: string;
  user: User;
  movie: Movie;
  content: string;
  timestamp: string;
  likes: number;
  retweets: number;
  replies: number;
  bookmarks: number;
  isLiked: boolean;
  isRetweeted: boolean;
  isBookmarked: boolean;
  images?: string[];
  spoiler: boolean;
  rating?: number;
}

export interface MovieActivityPost {
  id: string;
  user: User;
  movie: Movie;
  activityType: 'rating' | 'review' | 'recommendation';
  rating: 'loved' | 'liked' | 'disliked';
  review?: string;
  timestamp: string;
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
  isBookmarked: boolean;
  watchedWith: string[];
  recommendation?: 'yes' | 'no' | null;
}

export interface Comment {
  id: string;
  user: User;
  content: string;
  timestamp: string;
  likes: number;
  isLiked: boolean;
} 