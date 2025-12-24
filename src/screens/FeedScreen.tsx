import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, ActivityIndicator, FlatList, Modal, Animated, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie } from '../types';
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, getUpcomingMovies, getThisYearsBestMovies, getImageUrl, IMAGE_SIZES } from '../services/tmdbApi';
import { ENV } from '../config/env';
import { useNavigation } from '@react-navigation/native';
import { ScrollView as RNScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';

import { LinearGradient } from 'expo-linear-gradient';
import { formatRuntime, formatRuntimeForStorage } from '../utils/runtimeUtils';
import { getMovieDetails } from '../services/tmdbApi';
import { useProfile } from '../context/ProfileContext';
import { useUserProfile } from '../context/UserProfileContext';
import { useLibrary } from '../context/LibraryContext';
// Removed DiscoverCategories - using popular movies grid instead
import GenreBlocks from '../components/GenreBlocks';
import StreamingBlocks from '../components/StreamingBlocks';
import RecommendationModal from '../components/RecommendationModal';
import GenrePage from './GenrePage';
import StreamingPage from './StreamingPage';
import { SimpleForYou } from '../components/SimpleForYou';
import OnboardingNotification from '../components/OnboardingNotification';


const TABS = ['#DISCOVER', '#TRENDING', '#FORYOU'];

// Spotify-style genre definitions with colors
const SPOTIFY_GENRES = [
  { id: 28, name: 'Action', color: '#E13300' },
  { id: 35, name: 'Comedy', color: '#1E3264' },
  { id: 18, name: 'Drama', color: '#8D67AB' },
  { id: 27, name: 'Horror', color: '#BA5D07' },
  { id: 878, name: 'Sci-Fi', color: '#0D73EC' },
  { id: 10749, name: 'Romance', color: '#E8115B' },
  { id: 53, name: 'Thriller', color: '#148A08' },
  { id: 16, name: 'Animation', color: '#E1118C' },
  { id: 99, name: 'Documentary', color: '#8C1932' },
  { id: 14, name: 'Fantasy', color: '#D84000' },
  { id: 80, name: 'Crime', color: '#777777' },
  { id: 9648, name: 'Mystery', color: '#2D46B9' },
];

// Module-level cache to persist across component remounts
let discoverCache: {
  movies: Movie[];
  pageOffset: number;
  tappedMovies: Set<string>;
} | null = null;

// Genre IDs to rotate through daily
const DAILY_GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 35, name: 'Comedy' },
  { id: 18, name: 'Drama' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 53, name: 'Thriller' },
  { id: 16, name: 'Animation' }
];

/**
 * Get today's genre ID based on the date.
 * This rotates daily so users see variety.
 */
function getDailyGenre() {
  const today = new Date();
  const index = today.getDate() % DAILY_GENRES.length;
  return DAILY_GENRES[index];
}

function getTodayKey() {
  const today = new Date();
  return today.toISOString().slice(0, 10);
}

interface FeedScreenProps {
  onPressMovie?: (movie: Movie) => void;
  onOpenNotifications?: () => void;
  userActionPosts?: any[];
  onTabPress?: (tab: string) => void;
  onFeedTabChange?: (tabIndex: number) => void;
  initialActiveTab?: number;
  onOpenProfileOverlay?: () => void;
}

// User activity types
interface UserActivity {
  id: string;
  name: string;
  username: string;
  verified: boolean;
  photo: string;
  movie: {
    title: string;
    year: number;
    director: string;
    genres: string[];
    runtime: string;
    rating: number;
    poster: string;
  };
  action: 'reviewed' | 'watched' | 'saved' | 'loved' | 'liked' | 'logged' | 'watched_date';
  time: string;
  review?: string;
  comments: number;
  likes: number;
  shares: number;
  watchedCount: number;
  rating?: 'loved' | 'liked' | 'disliked';
  watchDate?: string;
  movieCount?: number; // For "logged X movies" posts
  movies?: Array<{ // For multiple movies in "logged" posts
    title: string;
    year: number;
    director: string;
    poster: string;
  }>;
}

// Global user activity feed - this would typically be stored in a database
let USER_ACTIVITY_FEED: UserActivity[] = [
  // Only real activities will be added here dynamically
];

// Function to add user activity to the feed
export const addUserActivity = (activity: Omit<UserActivity, 'id' | 'time' | 'comments' | 'likes' | 'shares' | 'watchedCount'>) => {
  const newActivity: UserActivity = {
    ...activity,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    time: 'now',
    comments: 0,
    likes: 0,
    shares: 0,
    watchedCount: 0,
  };
  
  // Add to the beginning of the feed
  USER_ACTIVITY_FEED.unshift(newActivity);
  
  // Keep only the last 50 activities to prevent memory issues
  if (USER_ACTIVITY_FEED.length > 50) {
    USER_ACTIVITY_FEED = USER_ACTIVITY_FEED.slice(0, 50);
  }
  
  console.log('🎬 Social Feed: Activity added! Total activities:', USER_ACTIVITY_FEED.length);
  console.log('🎬 Social Feed: Latest activity:', newActivity.movie.title, '-', newActivity.action);
};

// Function to get user activities (no social feed)
const getUserActivities = () => {
  // Only show current user's activities
  return USER_ACTIVITY_FEED.filter(activity => {
    return activity.username === 'christian' || activity.username === '@christian';
  });
};

// Mock social feed data for "For You" tab
const getMockSocialFeed = (): UserActivity[] => {
  return [
    {
      id: '1',
      name: 'Taylor Swift',
      username: '@tay',
      verified: true,
      photo: 'https://i.pravatar.cc/150?img=47',
      movie: {
        title: 'The Dark Knight',
        year: 2008,
        director: 'Christopher Nolan',
        genres: ['Action', 'Crime', 'Drama'],
        runtime: '152 min',
        rating: 9.0,
        poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
      },
      action: 'logged',
      time: '2h',
      movieCount: 6,
      movies: [
        { title: 'The Dark Knight', year: 2008, director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
        { title: 'Inception', year: 2010, director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg' },
        { title: 'Parasite', year: 2019, director: 'Bong Joon-ho', poster: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' },
        { title: 'Dune', year: 2021, director: 'Denis Villeneuve', poster: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg' },
        { title: 'Everything Everywhere All at Once', year: 2022, director: 'Daniels', poster: 'https://image.tmdb.org/t/p/w500/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg' },
        { title: 'The Matrix', year: 1999, director: 'Lana Wachowski, Lilly Wachowski', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
      ],
      comments: 12,
      likes: 89,
      shares: 5,
      watchedCount: 0,
    },
    {
      id: '2',
      name: 'Alex Chen',
      username: '@alex',
      verified: false,
      photo: 'https://i.pravatar.cc/150?img=12',
      movie: {
        title: 'Inception',
        year: 2010,
        director: 'Christopher Nolan',
        genres: ['Action', 'Sci-Fi', 'Thriller'],
        runtime: '148 min',
        rating: 8.8,
        poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
      },
      action: 'loved',
      time: '4h',
      rating: 'loved',
      comments: 24,
      likes: 156,
      shares: 8,
      watchedCount: 0,
    },
    {
      id: '3',
      name: 'Jordan Kim',
      username: '@jordan',
      verified: true,
      photo: 'https://i.pravatar.cc/150?img=33',
      movie: {
        title: 'Parasite',
        year: 2019,
        director: 'Bong Joon-ho',
        genres: ['Comedy', 'Drama', 'Thriller'],
        runtime: '132 min',
        rating: 8.5,
        poster: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
      },
      action: 'watched_date',
      time: '6h',
      watchDate: '2024-01-15',
      comments: 8,
      likes: 42,
      shares: 2,
      watchedCount: 0,
    },
    {
      id: '4',
      name: 'Sam Rivera',
      username: '@sam',
      verified: false,
      photo: 'https://i.pravatar.cc/150?img=68',
      movie: {
        title: 'Dune',
        year: 2021,
        director: 'Denis Villeneuve',
        genres: ['Sci-Fi', 'Adventure'],
        runtime: '155 min',
        rating: 8.0,
        poster: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
      },
      action: 'saved',
      time: '8h',
      comments: 5,
      likes: 31,
      shares: 1,
      watchedCount: 0,
    },
    {
      id: '5',
      name: 'Morgan Lee',
      username: '@morgan',
      verified: true,
      photo: 'https://i.pravatar.cc/150?img=51',
      movie: {
        title: 'Everything Everywhere All at Once',
        year: 2022,
        director: 'Daniels',
        genres: ['Action', 'Comedy', 'Drama'],
        runtime: '139 min',
        rating: 8.1,
        poster: 'https://image.tmdb.org/t/p/w500/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg',
      },
      action: 'liked',
      time: '10h',
      rating: 'liked',
      comments: 18,
      likes: 94,
      shares: 4,
      watchedCount: 0,
    },
    {
      id: '6',
      name: 'Casey Park',
      username: '@casey',
      verified: false,
      photo: 'https://i.pravatar.cc/150?img=20',
      movie: {
        title: 'The Matrix',
        year: 1999,
        director: 'Lana Wachowski, Lilly Wachowski',
        genres: ['Action', 'Sci-Fi'],
        runtime: '136 min',
        rating: 8.7,
        poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
      },
      action: 'watched',
      time: '12h',
      comments: 15,
      likes: 67,
      shares: 3,
      watchedCount: 0,
    },
    {
      id: '7',
      name: 'Riley Martinez',
      username: '@riley',
      verified: true,
      photo: 'https://i.pravatar.cc/150?img=25',
      movie: {
        title: 'Interstellar',
        year: 2014,
        director: 'Christopher Nolan',
        genres: ['Adventure', 'Drama', 'Sci-Fi'],
        runtime: '169 min',
        rating: 8.6,
        poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
      },
      action: 'loved',
      time: '1d',
      rating: 'loved',
      review: 'Mind-blowing! The visuals and story are incredible.',
      comments: 32,
      likes: 201,
      shares: 12,
      watchedCount: 0,
    },
    {
      id: '8',
      name: 'Quinn Anderson',
      username: '@quinn',
      verified: false,
      photo: 'https://i.pravatar.cc/150?img=15',
      movie: {
        title: 'Get Out',
        year: 2017,
        director: 'Jordan Peele',
        genres: ['Horror', 'Mystery', 'Thriller'],
        runtime: '104 min',
        rating: 7.8,
        poster: 'https://image.tmdb.org/t/p/w500/tFXcEccSQMf3lfhfXKSU9iRBpa3.jpg',
      },
      action: 'watched_date',
      time: '1d',
      watchDate: '2024-01-14',
      comments: 9,
      likes: 58,
      shares: 2,
      watchedCount: 0,
    },
  ];
};

// Helper function to add user review activity
export const addUserReview = (movie: Movie, reviewText: string, userProfile: any) => {
  const userData = {
    name: userProfile.displayName,
    username: userProfile.username,
    verified: userProfile.verified,
    photo: 'green', // Using green color instead of external image
  };
  addUserActivity({
    ...userData,
    movie: {
      title: movie.title,
      year: movie.year || 2024,
      director: movie.director || 'Unknown',
      genres: movie.genre || ['Unknown'],
      runtime: movie.runtime || 'Unknown',
      rating: movie.rating || 0,
      poster: movie.poster,
    },
    action: 'reviewed',
    review: reviewText,
  });
};

// Helper function to add user watched activity
export const addUserWatched = (movie: Movie, userProfile: any) => {
  const userData = {
    name: userProfile.displayName,
    username: userProfile.username,
    verified: userProfile.verified,
    photo: 'green', // Using green color instead of external image
  };
  addUserActivity({
    ...userData,
    movie: {
      title: movie.title,
      year: movie.year || 2024,
      director: movie.director || 'Unknown',
      genres: movie.genre || ['Unknown'],
      runtime: movie.runtime || 'Unknown',
      rating: movie.rating || 0,
      poster: movie.poster,
    },
    action: 'watched',
  });
};

// Helper function to add user saved activity
export const addUserSaved = (movie: Movie, userProfile: any) => {
  const userData = {
    name: userProfile.displayName,
    username: userProfile.username,
    verified: userProfile.verified,
    photo: 'green', // Using green color instead of external image
  };
  addUserActivity({
    ...userData,
    movie: {
      title: movie.title,
      year: movie.year || 2024,
      director: movie.director || 'Unknown',
      genres: movie.genre || ['Unknown'],
      runtime: movie.runtime || 'Unknown',
      rating: movie.rating || 0,
      poster: movie.poster,
    },
    action: 'saved',
  });
};

/*
HOW TO USE THIS SYSTEM:

1. Import the functions in any screen where you want to add user activities:
   import { addUserReview, addUserWatched, addUserSaved } from '../screens/FeedScreen';

2. Call the functions when users perform actions:
   
   // When user writes a review
   addUserReview(movie, "This movie was amazing!", 'yourusername', 'your-photo-url');
   
   // When user marks a movie as watched
   addUserWatched(movie, 'yourusername', 'your-photo-url');
   
   // When user saves a movie
   addUserSaved(movie, 'yourusername', 'your-photo-url');

3. The activities will automatically appear in the Friends tab of the FeedScreen
   with your username and profile picture.

4. The activities are stored in memory for this session. In a real app,
   you'd want to persist this data to a database.
*/

// Place all mock playlist data objects (MASONRY_PLAYLIST, VERTICAL_LIST_PLAYLIST, etc.) at the top level of the file, before the FeedScreen component, and not inside any other object or function. Ensure each object is separated by a newline and all braces are closed properly.
const MASONRY_PLAYLIST = {
  id: 'masonry-grid',
  title: 'Masonry Grid',
  movies: [
    { id: '21', title: 'The Lighthouse', director: 'Robert Eggers', poster: 'https://image.tmdb.org/t/p/w500/3nk9UoepYmv1G9oP18q6JJCeYwN.jpg' },
    { id: '22', title: 'Portrait of a Lady on Fire', director: 'Céline Sciamma', poster: 'https://image.tmdb.org/t/p/w500/7gsI2jUQbHE6nRzF1A2U5zVZr6C.jpg' },
    { id: '23', title: 'Moonrise Kingdom', director: 'Wes Anderson', poster: 'https://image.tmdb.org/t/p/w500/wcPhABuY2tc8Pue1a8bLhY5lLwN.jpg' },
    { id: '24', title: 'Lady Bird', director: 'Greta Gerwig', poster: 'https://image.tmdb.org/t/p/w500/iySFtKLrWvVzXzlFj7x1zalxi5G.jpg' },
  ],
};

const VERTICAL_LIST_PLAYLIST = {
  id: 'vertical-list',
  title: 'Vertical List',
  movies: [
    { id: '1', title: 'Casablanca', director: 'Michael Curtiz', poster: 'https://image.tmdb.org/t/p/w500/5KCVkau1HEl7ZzfPsKAPM0sMiKc.jpg', desc: 'A classic film about love and sacrifice.' },
    { id: '2', title: 'Citizen Kane', director: 'Orson Welles', poster: 'https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg', desc: 'A story of power, loss, and the pursuit of happiness.' },
    { id: '3', title: 'The Godfather', director: 'Francis Ford Coppola', poster: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg', desc: 'A tale of crime, betrayal, and redemption.' },
    { id: '4', title: 'Vertigo', director: 'Alfred Hitchcock', poster: 'https://image.tmdb.org/t/p/w500/9od9r5A6y5N2lR5QmA4QhFz1gkF.jpg', desc: 'A psychological thriller about obsession and fear.' },
  ],
};

const HERO_MINI_GRID_PLAYLIST = {
  id: 'hero-mini-grid',
  title: 'Hero + Mini Grid',
  hero: {
    title: 'Spirited Away',
    director: 'Hayao Miyazaki',
    poster: 'https://image.tmdb.org/t/p/w500/oRvMaJOmapypFUcQqpgHMZA6qL9.jpg',
  },
  minis: [
    { id: '5', title: '8½', director: 'Federico Fellini', poster: 'https://image.tmdb.org/t/p/w500/4XM8DUTQb3lhLemJC51Jx4a2EuA.jpg' },
    { id: '6', title: 'Breathless', director: 'Jean-Luc Godard', poster: 'https://image.tmdb.org/t/p/w500/2CAL2433ZeIihfX1Hb2139CX0pW.jpg' },
    { id: '7', title: 'Persona', director: 'Ingmar Bergman', poster: 'https://image.tmdb.org/t/p/w500/rlCRM7U5g2hcU1O8ylGcqsMYHIP.jpg' },
    { id: '8', title: 'Rashomon', director: 'Akira Kurosawa', poster: 'https://image.tmdb.org/t/p/w500/1E5baAaEse26fej7uHcjOgEE2t2.jpg' },
  ],
};

const CAROUSEL_PLAYLIST = {
  id: 'carousel',
  title: 'Carousel with Peek',
  movies: [
    { id: '9', title: 'Inception', director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/edv5CZvWj09upOsy2Y6IwDhK8bt.jpg' },
    { id: '10', title: 'Arrival', director: 'Denis Villeneuve', poster: 'https://image.tmdb.org/t/p/w500/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg' },
    { id: '11', title: 'Blade Runner 2049', director: 'Denis Villeneuve', poster: 'https://image.tmdb.org/t/p/w500/aMpyrCizvSdc0UIMblJ1srVgAEF.jpg' },
    { id: '12', title: 'The Matrix', director: 'Lana Wachowski, Lilly Wachowski', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
    { id: '13', title: 'Parasite', director: 'Bong Joon-ho', poster: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' },
    { id: '14', title: 'No Country for Old Men', director: 'Joel Coen, Ethan Coen', poster: 'https://image.tmdb.org/t/p/w500/6d5XOczc226jECq0LIX0siKtgHR.jpg' },
    { id: '15', title: 'Moonlight', director: 'Barry Jenkins', poster: 'https://image.tmdb.org/t/p/w500/8AQRfTuTHeFTddZN4IUAqprN8Od.jpg' },
    { id: '16', title: 'The Shape of Water', director: 'Guillermo del Toro', poster: 'https://image.tmdb.org/t/p/w500/9zfwPffUXpBrEP26yp0q1ckXDcj.jpg' },
    { id: '17', title: 'Amélie', director: 'Jean-Pierre Jeunet', poster: 'https://image.tmdb.org/t/p/w500/sZb1J1iKs6Eo5lF8Qh1g0K1T1pA.jpg' },
    { id: '18', title: 'Paddington 2', director: 'Paul King', poster: 'https://image.tmdb.org/t/p/w500/6DrHO1jr3qVrViUO6s6kFiAGM7.jpg' },
    { id: '19', title: 'The Grand Budapest Hotel', director: 'Wes Anderson', poster: 'https://image.tmdb.org/t/p/w500/nX5XotM9yprCKarRH4fzOq1VM1J.jpg' },
    { id: '20', title: 'Sing Street', director: 'John Carney', poster: 'https://image.tmdb.org/t/p/w500/4wBG5kbfagTQclETblPRRGihk0I.jpg' },
  ],
};

const MAGAZINE_PLAYLIST = {
  id: 'magazine-spread',
  title: 'Magazine Spread',
  movies: [
    { id: '21', title: 'The Lighthouse', director: 'Robert Eggers', poster: 'https://image.tmdb.org/t/p/w500/3nk9UoepYmv1G9oP18q6JJCeYwN.jpg' },
    { id: '22', title: 'Portrait of a Lady on Fire', director: 'Céline Sciamma', poster: 'https://image.tmdb.org/t/p/w500/7gsI2jUQbHE6nRzF1A2U5zVZr6C.jpg' },
    { id: '23', title: 'Moonrise Kingdom', director: 'Wes Anderson', poster: 'https://image.tmdb.org/t/p/w500/wcPhABuY2tc8Pue1a8bLhY5lLwN.jpg' },
    { id: '24', title: 'Lady Bird', director: 'Greta Gerwig', poster: 'https://image.tmdb.org/t/p/w500/iySFtKLrWvVzXzlFj7x1zalxi5G.jpg' },
  ],
};

const STAGGERED_PLAYLIST = {
  id: 'staggered-alternating',
  title: 'Staggered Alternating',
  movies: [
    { id: '25', title: 'The Dark Knight', director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
    { id: '26', title: 'Boogie Nights', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6BqrQbQ9k1bQ6nK8t2uQ6Xo8XzE.jpg' },
    { id: '27', title: 'Magnolia', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg' },
    { id: '28', title: 'There Will Be Blood', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/2TeJfUZMGolfDdW6DKhfIWqvq8y.jpg' },
    { id: '29', title: 'Phantom Thread', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6NUaatlERezN7D21A9znTwl5yL0.jpg' },
    { id: '30', title: 'Django Unchained', director: 'Quentin Tarantino', poster: 'https://image.tmdb.org/t/p/w500/7oWY8VDWW7thTzWh3OKYRkWUlD5.jpg' },
    { id: '31', title: 'The Social Network', director: 'David Fincher', poster: 'https://image.tmdb.org/t/p/w500/n0ybibhJtQ5icDqTp8eRytcIHJx.jpg' },
    { id: '32', title: 'How to Train Your Dragon', director: 'Dean DeBlois, Chris Sanders', poster: 'https://image.tmdb.org/t/p/w500/ygGmAO60t8GyqUo9xYeYxSZAR3b.jpg' },
    { id: '33', title: 'La La Land', director: 'Damien Chazelle', poster: 'https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg' },
    { id: '34', title: 'Coco', director: 'Lee Unkrich', poster: 'https://image.tmdb.org/t/p/w500/askg3SMvhqEl4OL52YuvdtY40Yb.jpg' },
    { id: '35', title: 'The Matrix', director: 'The Wachowskis', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
    { id: '36', title: 'Past Lives', director: 'David Lynch', poster: 'https://image.tmdb.org/t/p/w500/kdPMUMJzyYAc4roD52qavX0nLIC.jpg' },
    { id: '37', title: 'Oppenheimer', director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/8FhKnPpql374qyyHAkZDld93IUw.jpg' },
    { id: '38', title: 'The Dark Knight', director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
    { id: '39', title: 'Boogie Nights', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6BqrQbQ9k1bQ6nK8t2uQ6Xo8XzE.jpg' },
    { id: '40', title: 'Magnolia', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg' },
    { id: '41', title: 'There Will Be Blood', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/2TeJfUZMGolfDdW6DKhfIWqvq8y.jpg' },
    { id: '42', title: 'Phantom Thread', director: 'Paul Thomas Anderson', poster: 'https://image.tmdb.org/t/p/w500/6NUaatlERezN7D21A9znTwl5yL0.jpg' },
    { id: '43', title: 'Django Unchained', director: 'Quentin Tarantino', poster: 'https://image.tmdb.org/t/p/w500/7oWY8VDWW7thTzWh3OKYRkWUlD5.jpg' },
    { id: '44', title: 'The Social Network', director: 'David Fincher', poster: 'https://image.tmdb.org/t/p/w500/n0ybibhJtQ5icDqTp8eRytcIHJx.jpg' },
    { id: '45', title: 'How to Train Your Dragon', director: 'Dean DeBlois, Chris Sanders', poster: 'https://image.tmdb.org/t/p/w500/ygGmAO60t8GyqUo9xYeYxSZAR3b.jpg' },
    { id: '46', title: 'La La Land', director: 'Damien Chazelle', poster: 'https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg' },
    { id: '47', title: 'Coco', director: 'Lee Unkrich', poster: 'https://image.tmdb.org/t/p/w500/askg3SMvhqEl4OL52YuvdtY40Yb.jpg' },
    { id: '48', title: 'The Matrix', director: 'The Wachowskis', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
    { id: '49', title: 'Past Lives', director: 'David Lynch', poster: 'https://image.tmdb.org/t/p/w500/kdPMUMJzyYAc4roD52qavX0nLIC.jpg' },
    { id: '50', title: 'Oppenheimer', director: 'Christopher Nolan', poster: 'https://image.tmdb.org/t/p/w500/8FhKnPpql374qyyHAkZDld93IUw.jpg' },
  ],
};

const DOUBLE_FEATURE_PLAYLIST = {
  id: 'black-white-cinema',
  title: 'Black & White: Cinema',
  movies: [
    { id: '21', title: 'The Lighthouse', director: 'Robert Eggers', poster: 'https://image.tmdb.org/t/p/w500/3nk9UoepYmv1G9oP18q6JJCeYwN.jpg' },
    { id: '22', title: 'Portrait of a Lady on Fire', director: 'Céline Sciamma', poster: 'https://image.tmdb.org/t/p/w500/7gsI2jUQbHE6nRzF1A2U5zVZr6C.jpg' },
    { id: '23', title: 'Moonrise Kingdom', director: 'Wes Anderson', poster: 'https://image.tmdb.org/t/p/w500/wcPhABuY2tc8Pue1a8bLhY5lLwN.jpg' },
    { id: '24', title: 'Lady Bird', director: 'Greta Gerwig', poster: 'https://image.tmdb.org/t/p/w500/iySFtKLrWvVzXzlFj7x1zalxi5G.jpg' },
  ],
};



const SOCIAL_FEED = [
  {
    id: '1',
    name: 'Sarah Chen',
    username: 'cinemafanatic',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/women/44.jpg',
    movie: {
      title: 'Fight Club',
      year: 1999,
      director: 'David Fincher',
      genres: ['Drama'],
      runtime: '2h 19m',
      rating: 8.8,
      poster: 'https://image.tmdb.org/t/p/w500/bptfVGEQuv6vDTIMVCHjJ9Dz8PX.jpg',
    },
    action: 'reviewed',
    time: '2h',
    review: "Just finished La La Land and I can't get the music out of my head. The ending hit me right in the feels.",
    comments: 156,
    likes: 1200,
    shares: 45,
    watchedCount: 112,
  },
  {
    id: '0',
    name: 'Lucas Martin',
    username: 'lucasmartin',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/men/24.jpg',
    movie: {
      title: 'Midnight in Paris',
      year: 2011,
      director: 'Woody Allen',
      genres: ['Fantasy', 'Comedy', 'Romance'],
      runtime: '1h 34m',
      rating: 7.5,
      poster: 'https://image.tmdb.org/t/p/w500/4wBG5kbfagTQclETblPRRGihk0I.jpg',
    },
    action: 'reviewed',
    time: '1h',
    review: "Midnight in Paris is a whimsical, nostalgic journey through time. The film beautifully captures the magic of Paris and the allure of the past. Owen Wilson is charming, and the cameos of famous artists and writers are delightful. It's a love letter to art, romance, and the city itself.",
    comments: 34,
    likes: 210,
    shares: 7,
    watchedCount: 39,
  },
  {
    id: '2',
    name: 'Olivia Bennett',
    username: 'oliviabennett',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/women/22.jpg',
    movie: {
      title: 'Citizen Kane',
      year: 1941,
      director: 'Orson Welles',
      genres: ['Drama', 'Mystery'],
      runtime: '1h 59m',
      rating: 8.0,
      poster: 'https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg',
    },
    action: 'reviewed',
    time: '3h',
    review: "Citizen Kane is a film that truly lives up to its legendary status. Orson Welles' direction and performance are nothing short of revolutionary, and the cinematography still feels fresh and innovative decades later. The story unfolds like a puzzle, drawing you in with every new revelation about Kane's life. It's a meditation on power, loss, and the elusive nature of happiness. Every time I watch it, I notice something new—whether it's a subtle camera movement or a line of dialogue that hits differently. A must-see for anyone who loves cinema.",
    comments: 120,
    likes: 950,
    shares: 30,
    watchedCount: 77,
  },
  {
    id: '3',
    name: 'David Rodriguez',
    username: 'filmcritic_dave',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/men/32.jpg',
    movie: {
      title: 'How to Train Your Dragon',
      year: 2010,
      director: 'Dean DeBlois, Chris Sanders',
      genres: ['Animation', 'Adventure', 'Family', 'Fantasy'],
      runtime: '1h 38m',
      rating: 8.1,
      poster: 'https://image.tmdb.org/t/p/w500/ygGmAO60t8GyqUo9xYeYxSZAR3b.jpg',
    },
    action: 'reviewed',
    time: '4h',
    review: "A heartwarming adventure with stunning animation and a great message. Toothless is the best dragon buddy ever.",
    comments: 98,
    likes: 870,
    shares: 22,
    watchedCount: 45,
  },
  {
    id: '4',
    name: 'Emily Park',
    username: 'emilypark',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/women/65.jpg',
    movie: {
      title: 'La La Land',
      year: 2016,
      director: 'Damien Chazelle',
      genres: ['Comedy', 'Drama', 'Music', 'Romance'],
      runtime: '2h 8m',
      rating: 8.0,
      poster: 'https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg',
    },
    action: 'watched',
    time: '6h',
    review: "Just finished La La Land and I can't get the music out of my head. The ending hit me right in the feels.",
    comments: 45,
    likes: 410,
    shares: 10,
    watchedCount: 67,
  },
  {
    id: '5',
    name: 'Marcus Lee',
    username: 'marcuslee',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/men/77.jpg',
    movie: {
      title: 'The Dark Knight',
      year: 2008,
      director: 'Christopher Nolan',
      genres: ['Action', 'Crime', 'Drama', 'Thriller'],
      runtime: '2h 32m',
      rating: 9.0,
      poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    },
    action: 'saved',
    time: '8h',
    review: "Added The Dark Knight to my watchlist. Can't wait to rewatch Heath Ledger's Joker.",
    comments: 30,
    likes: 320,
    shares: 8,
    watchedCount: 23,
  },
  {
    id: '6',
    name: 'Priya Singh',
    username: 'priyasingh',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/women/12.jpg',
    movie: {
      title: 'Spirited Away',
      year: 2001,
      director: 'Hayao Miyazaki',
      genres: ['Animation', 'Family', 'Fantasy'],
      runtime: '2h 5m',
      rating: 8.6,
      poster: 'https://image.tmdb.org/t/p/w500/oRvMaJOmapypFUcQqpgHMZA6qL9.jpg',
    },
    action: 'watched',
    time: '10h',
    review: "Spirited Away is pure magic. Studio Ghibli never disappoints. The visuals and story are unforgettable.",
    comments: 52,
    likes: 510,
    shares: 14,
    watchedCount: 55,
  },
  {
    id: '7',
    name: 'Jake Miller',
    username: 'jakem',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/men/41.jpg',
    movie: {
      title: 'Django Unchained',
      year: 2012,
      director: 'Quentin Tarantino',
      genres: ['Drama', 'Western'],
      runtime: '2h 45m',
      rating: 8.4,
      poster: 'https://image.tmdb.org/t/p/w500/7oWY8VDWW7thTzWh3OKYRkWUlD5.jpg',
    },
    action: 'reviewed',
    time: '12h',
    review: "Django Unchained is brutal, stylish, and unforgettable. Tarantino delivers again.",
    comments: 61,
    likes: 600,
    shares: 19,
    watchedCount: 88,
  },
  {
    id: '8',
    name: 'Sophia Turner',
    username: 'sophiaturner',
    verified: false,
    photo: 'https://randomuser.me/api/portraits/women/50.jpg',
    movie: {
      title: 'The Social Network',
      year: 2010,
      director: 'David Fincher',
      genres: ['Drama', 'Biography'],
      runtime: '2h',
      rating: 7.7,
      poster: 'https://image.tmdb.org/t/p/w500/n0ybibhJtQ5icDqTp8eRytcIHJx.jpg',
    },
    action: 'reviewed',
    time: '14h',
    review: "The Social Network is a masterclass in storytelling and character study. Fincher's direction is razor-sharp, and Aaron Sorkin's script is packed with wit and tension. Every scene feels purposeful, and the pacing never lets up. Jesse Eisenberg delivers a career-defining performance as Mark Zuckerberg, making you both empathize with and recoil from his ambition. The score by Trent Reznor and Atticus Ross is haunting and elevates the film to another level. It's a movie that gets better with every rewatch, revealing new layers of complexity about friendship, betrayal, and the cost of success.",
    comments: 80,
    likes: 720,
    shares: 25,
    watchedCount: 101,
  },
];

const PTA_POSTERS = [
  {
    id: 'boogie-nights',
    title: 'Boogie Nights',
    director: 'Paul Thomas Anderson',
    poster: 'https://image.tmdb.org/t/p/w500/6BqrQbQ9k1bQ6nK8t2uQ6Xo8XzE.jpg',
  },
  {
    id: 'magnolia',
    title: 'Magnolia',
    director: 'Paul Thomas Anderson',
    poster: 'https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg',
  },
  {
    id: 'there-will-be-blood',
    title: 'There Will Be Blood',
    director: 'Paul Thomas Anderson',
    poster: 'https://image.tmdb.org/t/p/w500/2TeJfUZMGolfDdW6DKhfIWqvq8y.jpg',
  },
  {
    id: 'phantom-thread',
    title: 'Phantom Thread',
    director: 'Paul Thomas Anderson',
    poster: 'https://image.tmdb.org/t/p/w500/6NUaatlERezN7D21A9znTwl5yL0.jpg',
  },
];

const GENRES = [
  'Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Romance', 'Thriller', 'Animation', 'Documentary'
];

const MOOD_CHOICES = [
  'Laugh',
  'Cry',
  'Chill',
  'Thrill',
  'Romance',
  'Nostalgia',
  'Weird',
  'Inspire',
  'Comfort',
  'Mind-Bender',
  'Classic',
  'Wild',
  'True Story',
  'New Release',
  'Cult',
  'Family',
  'Visual',
  'Short',
  'Musical',
  'Doc',
  // Additional categories
  'Feel-Good',
  'Epic',
  'Dark',
  'Animated',
  'Sports',
  'Adventure',
  'Biopic',
];

const MOOD_SUBCATEGORIES: { [key: string]: string[] } = {
  'Laugh': ['Satire', 'Slapstick', 'Rom-Com', 'Dark Comedy', 'Parody', 'Stand-up', 'Screwball', 'Fish-out-of-water', 'Buddy Comedy', 'Mockumentary', 'Deadpan', 'Physical Comedy', 'Witty', 'Absurdist', 'Sitcom-style', 'Prank'],
  'Cry': ['Bittersweet', 'Tragedy', 'Heartwarming', 'Based on True Story', 'Loss', 'Redemption', 'Family Drama', 'Coming-of-age', 'Illness', 'Sacrifice', 'Reunion', 'Forgiveness', 'Hope', 'Inspiration', 'Legacy', 'Memory'],
  'Chill': ['Slow Burn', 'Slice of Life', 'Minimalist', 'Indie', 'Meditative', 'Atmospheric', 'Character Study', 'Observational', 'Quiet', 'Contemplative', 'Naturalistic', 'Understated', 'Gentle', 'Peaceful', 'Reflective', 'Zen-like'],
  'Thrill': ['Action', 'Suspense', 'Heist', 'Survival', 'Chase', 'Escape', 'Manhunt', 'Conspiracy', 'Betrayal', 'Countdown', 'High Stakes', 'Danger', 'Adrenaline', 'Tension', 'Cliffhanger', 'Pulse-pounding'],
  'Romance': ['First Love', 'Forbidden', 'Rom-Com', 'Drama', 'Second Chance', 'Enemies to Lovers', 'Long Distance', 'Age Gap', 'Cultural', 'Historical', 'Fairy Tale', 'Realistic', 'Passionate', 'Sweet', 'Complex', 'Epic'],
  'Nostalgia': ['80s', '90s', 'Childhood', 'Classic', 'Retro', 'Vintage', 'Throwback', 'Coming-of-age', 'High School', 'College', 'Summer', 'Holiday', 'Family', 'Friendship', 'Memory Lane', 'Time Capsule'],
  'Weird': ['Surreal', 'Absurd', 'Experimental', 'Cult', 'Avant-garde', 'Lynchian', 'Mind-bending', 'Unconventional', 'Offbeat', 'Quirky', 'Bizarre', 'Dreamlike', 'Abstract', 'Unpredictable', 'Strange', 'Unique'],
  'Inspire': ['Uplifting', 'Overcoming Odds', 'Sports', 'Biography', 'Motivation', 'Achievement', 'Transformation', 'Leadership', 'Innovation', 'Courage', 'Perseverance', 'Success', 'Dreams', 'Change', 'Impact', 'Legacy'],
  'Comfort': ['Feel-good', 'Family', 'Rewatchable', 'Light', 'Cozy', 'Warm', 'Familiar', 'Safe', 'Gentle', 'Soothing', 'Relaxing', 'Happy', 'Positive', 'Uplifting', 'Wholesome', 'Nostalgic'],
  'Mind-bender': ['Twist', 'Psychological', 'Nonlinear', 'Sci-Fi', 'Mystery', 'Puzzle', 'Complex', 'Layered', 'Ambiguous', 'Philosophical', 'Metaphysical', 'Reality-bending', 'Time Loop', 'Parallel Worlds', 'Consciousness', 'Identity'],
  'Classic': ['Oscar Winner', 'AFI Top 100', 'Black & White', 'Foreign', 'Golden Age', 'Masterpiece', 'Timeless', 'Influential', 'Groundbreaking', 'Iconic', 'Essential', 'Canon', 'Artistic', 'Cultural', 'Historical', 'Definitive'],
  'Wild ride': ['Fast-paced', 'Road Trip', 'Adventure', 'Crime', 'Chaos', 'Unpredictable', 'Risky', 'Dangerous', 'Exciting', 'Thrilling', 'Intense', 'Action-packed', 'High Energy', 'Dynamic', 'Explosive', 'Unstoppable'],
  'True story': ['Biography', 'Docudrama', 'Historical', 'Crime', 'Sports', 'Politics', 'Music', 'Art', 'Science', 'War', 'Survival', 'Discovery', 'Achievement', 'Scandal', 'Justice', 'Revolution'],
  'New release': ['2020s', 'Award Buzz', 'Streaming', 'Indie', 'Blockbuster', 'Festival', 'Critically Acclaimed', 'Fresh', 'Modern', 'Contemporary', 'Relevant', 'Trending', 'Popular', 'Hip', 'Current', 'Now'],
  'Cult': ['Midnight', 'Underground', 'B-movie', 'Fan Favorite', 'Cult Classic', 'Niche', 'Obscure', 'Alternative', 'Indie', 'Experimental', 'Controversial', 'Polarizing', 'Unique', 'Memorable', 'Quirky', 'Unconventional'],
  'Family': ['Animated', 'Kids', 'Animal', 'Holiday', 'Educational', 'Adventure', 'Fantasy', 'Musical', 'Comedy', 'Heartwarming', 'Safe', 'Fun', 'Entertaining', 'Wholesome', 'Inclusive', 'Multi-generational'],
  'Visual': ['Cinematography', 'Colorful', 'Epic', 'Artistic', 'Beautiful', 'Stunning', 'Visually Striking', 'Aesthetic', 'Photography', 'Design', 'Composition', 'Lighting', 'Spectacle', 'Immersive', 'Eye-catching', 'Gorgeous'],
  'Short': ['Short Film', 'Anthology', 'Animated', 'Experimental', 'Student', 'Independent', 'Artistic', 'Concise', 'Focused', 'Minimalist', 'Poetic', 'Abstract', 'Innovative', 'Creative', 'Bite-sized', 'Quick'],
  'Musical': ['Classic', 'Modern', 'Jukebox', 'Dance', 'Broadway', 'Opera', 'Jazz', 'Rock', 'Pop', 'Folk', 'Electronic', 'Orchestral', 'Choral', 'Instrumental', 'Vocal', 'Rhythm'],
  'Doc': ['Nature', 'Music', 'Crime', 'Social', 'Political', 'Historical', 'Scientific', 'Environmental', 'Cultural', 'Biographical', 'Investigative', 'Observational', 'Educational', 'Eye-opening', 'Revealing', 'Truth'],
  'Feel-good': ['Uplifting', 'Heartwarming', 'Comedy', 'Romance', 'Positive', 'Happy', 'Joyful', 'Cheerful', 'Optimistic', 'Inspiring', 'Motivating', 'Encouraging', 'Supportive', 'Friendly', 'Welcoming', 'Comforting'],
  'Epic': ['Historical', 'Fantasy', 'War', 'Adventure', 'Grand', 'Sweeping', 'Majestic', 'Spectacular', 'Monumental', 'Legendary', 'Mythical', 'Heroic', 'Ambitious', 'Large-scale', 'Immersive', 'Transporting'],
  'Dark': ['Noir', 'Psychological', 'Crime', 'Horror', 'Gritty', 'Disturbing', 'Intense', 'Moody', 'Atmospheric', 'Sinister', 'Mysterious', 'Suspenseful', 'Threatening', 'Unsettling', 'Provocative', 'Challenging'],
  'Animated': ['Family', 'Anime', 'Pixar', 'DreamWorks', 'Stop-motion', 'CGI', 'Hand-drawn', 'Computer', 'Traditional', 'Modern', 'Classic', 'Experimental', 'Fantasy', 'Adventure', 'Comedy', 'Drama'],
  'Sports': ['Underdog', 'Biography', 'Team', 'Olympics', 'Football', 'Basketball', 'Baseball', 'Soccer', 'Boxing', 'Racing', 'Swimming', 'Tennis', 'Golf', 'Hockey', 'Athletics', 'Competition'],
  'Adventure': ['Quest', 'Fantasy', 'Survival', 'Road Trip', 'Exploration', 'Discovery', 'Journey', 'Expedition', 'Treasure Hunt', 'Mystery', 'Danger', 'Challenge', 'Unknown', 'Wilderness', 'Exotic', 'Thrilling'],
  'Biopic': ['Music', 'Political', 'Sports', 'Historical', 'Artist', 'Scientist', 'Leader', 'Activist', 'Inventor', 'Explorer', 'Writer', 'Actor', 'Musician', 'Athlete', 'Visionary', 'Icon'],
  'War': ['WWII', 'Vietnam', 'Modern', 'Historical', 'Civil War', 'World War I', 'Cold War', 'Revolutionary', 'Medieval', 'Ancient', 'Contemporary', 'Anti-war', 'POW', 'Resistance', 'Espionage', 'Battle'],
  'Period Piece': ['Victorian', 'Medieval', 'Renaissance', 'Ancient', 'Colonial', 'Revolutionary', 'Industrial', 'Art Deco', 'Roaring 20s', 'Great Depression', 'Post-war', '1960s', '1970s', '1980s', '1990s', 'Early 2000s'],
  'Western': ['Classic', 'Modern', 'Spaghetti', 'Revisionist', 'Outlaw', 'Lawman', 'Frontier', 'Cattle Drive', 'Gold Rush', 'Indian Wars', 'Railroad', 'Settlers', 'Gunslinger', 'Ranch', 'Desert', 'Mountain'],
};

// GenreRows Component
const GenreRows: React.FC<{ 
  onPressMovie?: (movie: Movie) => void;
  isMovieSaved?: (id: string) => boolean;
  isMovieWatched?: (id: string) => boolean;
  getMovieRating?: (id: string) => "loved" | "liked" | "disliked" | null;
  getMovieRecommendation?: (id: string) => "loved" | "liked" | "disliked" | null;
  getRatingIcon?: (rating: "loved" | "liked" | "disliked" | null) => string;
  getRecommendationIcon?: (wouldRecommend: "loved" | "liked" | "disliked" | null) => string;
}> = ({ onPressMovie, isMovieSaved, isMovieWatched, getMovieRating, getMovieRecommendation, getRatingIcon, getRecommendationIcon }) => {
  const [genreData, setGenreData] = useState<{ [key: string]: Movie[] }>({});
  const [loading, setLoading] = useState<{ [key: string]: boolean }>({});
  const [usedMovieIds, setUsedMovieIds] = useState<Set<string>>(new Set()); // Track used movies

  // Configuration object for easy filter/sort changes
  const genreFetchConfig = {
    voteAverageMin: 7,
    voteCountMin: 500,
    releaseDateMin: '2000-01-01',
    sortBy: 'popularity.desc',
    resultsPerGenre: 18,
    displayPerGenre: 6 // How many to show in UI
  };

      // Enhanced genre fetching function
    const fetchGenreMovies = async (genreId: number | string, genreName: string) => {
      // Allow re-fetching for Action genre to get updated 2010-2020 movies
      if (genreName !== 'Action' && genreName !== 'Film School: Essentials' && genreName !== 'Dark Nights' && (genreData[genreName] || loading[genreName])) return;
      
      setLoading(prev => ({ ...prev, [genreName]: true }));
      
      try {
        const { discoverMovies } = require('../services/tmdbApi');
        
        const response = await discoverMovies({
          withGenres: genreId as number,
          sortBy: 'popularity.desc',
          'vote_average.gte': 6.0,
          'vote_count.gte': 100,
          page: 1
        });
        
        const movies = response.movies.slice(0, 6);
      
              // Filter out movies that have already been used in other genres (except Action)
        const availableMovies = movies.filter((movie: Movie) => !usedMovieIds.has(movie.id));
        
        // Take the first 6 movies for this genre
        const selectedMovies = availableMovies.slice(0, 6);
      
        // Add the selected movies to the used set
        setUsedMovieIds(prev => {
          const newSet = new Set(prev);
          selectedMovies.forEach((movie: Movie) => newSet.add(movie.id));
          return newSet;
        });
      
      setGenreData(prev => ({ 
        ...prev, 
        [genreName]: selectedMovies
      }));
      
              console.log(`✅ ${genreName} movies loaded:`, {
          genreId,
          genreName,
          totalResults: response.movies.length,
          availableAfterDedup: availableMovies.length,
          displayedResults: selectedMovies.length,
          movies: selectedMovies.map((m: Movie) => ({
            id: m.id,
            title: m.title,
            rating: m.rating,
            year: m.year
          }))
        });
      
    } catch (error) {
      console.error(`❌ Error fetching ${genreName} movies:`, error);
      // Don't update loading state on error to allow retry
    } finally {
      setLoading(prev => ({ ...prev, [genreName]: false }));
    }
  };

  // Genre definitions
  const genreRows = [
    { id: 'film-school-essentials', name: 'Block 1', isCustom: true },
    { id: 'dark-nights', name: 'Block 2', isCustom: true },
    { id: 18, name: 'Block 3' },
    { id: 14, name: 'Block 4' },
    { id: 27, name: 'Block 5' },
    { id: 53, name: 'Block 6' },
    { id: 16, name: 'Block 7' },
    { id: 12, name: 'Block 8' }
  ];



  // Batch fetch all genres with error handling
  const fetchAllGenres = async () => {
    console.log('🚀 Starting genre fetch with config:', genreFetchConfig);
    
    // Clear Action, Block 1, and Block 2 genre data to force re-fetch
    setGenreData(prev => {
      const newData = { ...prev };
      delete newData['Action'];
      delete newData['Block 1'];
      delete newData['Block 2'];
      return newData;
    });
    
    // Fetch all genres concurrently with individual error handling
    const fetchPromises = genreRows.map(genre => 
      fetchGenreMovies(genre.id, genre.name).catch(error => {
        console.error(`Failed to fetch ${genre.name}:`, error);
        return null; // Continue with other genres even if one fails
      })
    );
    
    await Promise.allSettled(fetchPromises);
    console.log('✅ All genre fetch attempts completed');
  };



  // Staff Picks section
  const [staffPicksData, setStaffPicksData] = useState<Movie[]>([]);
  const [staffPicksLoading, setStaffPicksLoading] = useState(false);

  // Staff Picks movie IDs - International Cinema Selection
  const staffPicksMovieIds = [
    '660120', // The Worst Person in the World
    '46738',  // Incendies
    '103663', // The Hunt
    '517814', // Capernaum
    '21575',  // A Prophet
    '580175'  // Another Round
  ];

  // Fetch Staff Picks movies
  const fetchStaffPicks = async () => {
    if (staffPicksLoading) return;
    
    setStaffPicksLoading(true);
    
    try {
      const { getMovieDetails } = require('../services/tmdbApi');
      
      // Fetch each movie by ID
      const moviePromises = staffPicksMovieIds.map(async (movieId) => {
        try {
          const movieData = await getMovieDetails(movieId);
          return movieData;
        } catch (error) {
          console.error(`Error fetching movie ${movieId}:`, error);
          return null;
        }
      });
      
      const movies = await Promise.all(moviePromises);
      const validMovies = movies.filter(movie => movie !== null);
      
      setStaffPicksData(validMovies);
    } catch (error) {
      console.error('Error fetching staff picks:', error);
    } finally {
      setStaffPicksLoading(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    // Clear existing data to force fresh fetch with new date range
    setStaffPicksData([]);
    fetchStaffPicks();
  }, []);

  // Fetch data for each genre row
  useEffect(() => {
    fetchAllGenres();
  }, []);

  return (
    <>
      {genreRows.map((genre, index) => (
        <View key={genre.name} style={{ marginBottom: 32 }}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            paddingHorizontal: 8,
          }}>
            <Text style={{
              color: '#fff',
              fontSize: 18,
              fontWeight: '600',
              fontFamily: 'monospace',
            }}>
              {genre.name}
            </Text>
            <Text style={{
              color: '#888',
              fontSize: 12,
              fontFamily: 'monospace',
            }}>
              {genreData[genre.name]?.length || 0} movies
            </Text>
          </View>

          {loading[genre.name] ? (
            <View style={{ alignItems: 'center', paddingVertical: 20 }}>
              <ActivityIndicator color="#fff" size="small" />
            </View>
          ) : genreData[genre.name] && genreData[genre.name].length > 0 ? (
            <FlatList
              data={genreData[genre.name]}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 8 }}
              renderItem={({ item }) => (
                <View style={[
                  styles.genreRowItemContainer,
                  // All genres same size as Staff Picks
                ]}>
                  <TouchableOpacity 
                    style={styles.genreRowItem}
                    activeOpacity={0.8}
                    onPress={(e) => handleDoubleTap(item, e)}
                  >
                    <Image source={{ uri: item.poster }} style={styles.genreRowPoster} />
                    {/* Instagram-style double-tap animation overlay */}
                    {doubleTapAnimation && doubleTapAnimation.movieId === item.id.toString() && (
                      <Animated.View
                        style={[
                          styles.doubleTapOverlay,
                          {
                            left: '50%',
                            top: '50%',
                            marginLeft: -30,
                            marginTop: -30,
                            opacity: doubleTapAnimValue,
                            transform: [
                              {
                                scale: doubleTapAnimValue.interpolate({
                                  inputRange: [0, 0.5, 1],
                                  outputRange: [0, 1.2, 1],
                                }),
                              },
                            ],
                          },
                        ]}
                        pointerEvents="none"
                      >
                        <Ionicons
                          name={doubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                          size={60}
                          color="#fff"
                          style={{
                            textShadowColor: 'rgba(0, 0, 0, 0.8)',
                            textShadowOffset: { width: 0, height: 2 },
                            textShadowRadius: 4,
                          }}
                        />
                      </Animated.View>
                    )}
                    
                    {/* Status icons */}
                    <View style={styles.genreRowTopIcons}>
                      {/* Saved icon */}
                      {isMovieSaved && isMovieSaved(item.id) && (
                        <View style={styles.genreRowStatusIconContainer}>
                          <Ionicons name="bookmark" size={14} color="#fff" />
                        </View>
                      )}
                      
                      {/* Checkmark icon for watched movies - show if watched (even without rating) */}
                      {isMovieWatched && isMovieWatched(item.id) && 
                       (!getMovieRating || !getMovieRating(item.id)) && 
                       (!getMovieRecommendation || !getMovieRecommendation(item.id)) && (
                        <View style={styles.genreRowStatusIconContainer}>
                          <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        </View>
                      )}
                      
                      {/* Rating icon for watched movies - only show if different from recommendation */}
                      {isMovieWatched && isMovieWatched(item.id) && getMovieRating && getMovieRating(item.id) && 
                       getMovieRecommendation && getMovieRating(item.id) !== getMovieRecommendation(item.id) && (
                        <View style={styles.genreRowStatusIconContainer}>
                          <Ionicons 
                            name={getRatingIcon && getRatingIcon(getMovieRating(item.id) || null) as any} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                      
                      {/* Recommendation icon for watched movies - show if exists */}
                      {isMovieWatched && isMovieWatched(item.id) && getMovieRecommendation && getMovieRecommendation(item.id) && (
                        <View style={styles.genreRowStatusIconContainer}>
                          <Ionicons 
                            name={getRecommendationIcon && getRecommendationIcon(getMovieRecommendation(item.id) || null) as any} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                  
                  {/* Movie info underneath poster */}
                  <View style={styles.genreRowTextContainer}>
                    <Text style={styles.genreRowTitle} numberOfLines={1} ellipsizeMode="tail">
                      {item.title}
                    </Text>
                    {item.director && <Text style={styles.genreRowDirector} numberOfLines={1}>{item.director}</Text>}
                  </View>
                </View>
              )}
            />
          ) : null}
        </View>
      ))}
    </>
  );
};

const FeedScreen: React.FC<FeedScreenProps> = ({ onPressMovie, onTabPress, onFeedTabChange, initialActiveTab, onOpenProfileOverlay }) => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState(initialActiveTab || 0);
  const { profilePictureUri } = useProfile();
  const { userProfile, loading } = useUserProfile();

  const { library, addToLibrary, removeFromLibrary } = useLibrary();
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingError, setTrendingError] = useState<string | null>(null);
  const [popularMovies, setPopularMovies] = useState<Movie[]>([]);
  const [popularLoading, setPopularLoading] = useState(false);
  const [popularError, setPopularError] = useState<string | null>(null);
  const [popularRefreshing, setPopularRefreshing] = useState(false);
  const [popularPageOffset, setPopularPageOffset] = useState(0); // Track which pages we've shown
  const [discoverTappedMovies, setDiscoverTappedMovies] = useState<Set<string>>(new Set()); // Track movies double-tapped on discover tab
  const lastFeedTabRef = useRef<number | null>(null); // Track last feed tab (0, 1, 2) to detect tab switches within home
  const wasOnHomeScreenRef = useRef<boolean>(true); // Track if we were on home screen
  
  // Onboarding notification state
  const [showOnboardingNotification, setShowOnboardingNotification] = useState(false);
  
  // Recommendation modal state
  const [showRecommendationModal, setShowRecommendationModal] = useState(false);
  
  // For You tab movies
  const [forYouMovies, setForYouMovies] = useState<Movie[]>([]);
  const [forYouLoading, setForYouLoading] = useState(false);
  const [forYouError, setForYouError] = useState<string | null>(null);
  
  // Genre functionality

  
  // Popular movies by year
  const [popularByYearData, setPopularByYearData] = useState<{ [key: string]: Movie[] }>({});
  const [popularByYearLoading, setPopularByYearLoading] = useState<{ [key: string]: boolean }>({});
  const [popularByYearUsedMovieIds, setPopularByYearUsedMovieIds] = useState<Set<string>>(new Set());
  // Removed shuffle state
  // Streak counter logic (same as library dashboard)
  function getCurrentStreak(watchedMovies: Movie[]) {
    if (!watchedMovies || watchedMovies.length === 0) return 0;
    // Get all unique watched dates as YYYY-MM-DD
    const dateValues = watchedMovies
      .map(m => m.watchDate ?? null)
      .filter(d => d !== null && d !== undefined);
    const dates = Array.from(new Set(dateValues.map(d => {
      const dateObj = typeof d === 'string' ? new Date(d) : d;
      if (!dateObj) return '';
      return dateObj.toISOString().slice(0, 10);
    }).filter(Boolean))).sort();
    if (dates.length === 0) return 0;
    let streak = 1;
    let current = 1;
    for (let i = dates.length - 1; i > 0; i--) {
      const curr = new Date(dates[i]);
      const prev = new Date(dates[i - 1]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        current++;
      } else {
        break;
      }
    }
    // If the last watched date is not today, streak is 0
    const today = new Date().toISOString().slice(0, 10);
    if (dates[dates.length - 1] !== today) return 0;
    return current;
  }
  // Import watchedMovies from context or props if needed
  // For now, mock watchedMovies as an empty array
  // Replace with real watchedMovies from context if available
  const watchedMovies: Movie[] = [];
  const currentStreak = getCurrentStreak(watchedMovies);

  // Activity summary logic
  const todayStr = new Date().toISOString().slice(0, 10);
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  const moviesToday = watchedMovies.filter(m => m.watchDate && new Date(m.watchDate).toISOString().slice(0, 10) === todayStr).length;
  const moviesThisMonth = watchedMovies.filter(m => {
    if (!m.watchDate) return false;
    const d = new Date(m.watchDate);
    return d.getFullYear() === thisYear && d.getMonth() === thisMonth;
  }).length;
  const moviesThisYear = watchedMovies.filter(m => m.watchDate && new Date(m.watchDate).getFullYear() === thisYear).length;

  // Restore from cache on mount if available
  useEffect(() => {
    if (discoverCache && popularMovies.length === 0) {
      setPopularMovies(discoverCache.movies);
      setPopularPageOffset(discoverCache.pageOffset);
      setDiscoverTappedMovies(new Set(discoverCache.tappedMovies));
    }
  }, []);

  // Save to cache whenever movies or offset changes
  useEffect(() => {
    if (popularMovies.length > 0) {
      discoverCache = {
        movies: popularMovies,
        pageOffset: popularPageOffset,
        tappedMovies: discoverTappedMovies,
      };
    }
  }, [popularMovies, popularPageOffset, discoverTappedMovies]);

  // Fetch top-rated movies when Discover tab (Tab 0) is active
  // Only fetch on the very first load ever - after that, use cache or keep showing where we left off
  useEffect(() => {
    if (activeTab !== 0) {
      return;
    }
    
    // Only fetch if we don't have movies and no cache exists
    if (popularMovies.length === 0 && !discoverCache) {
      setPopularLoading(true);
      setPopularError(null);
      // Start with pages 1, 2, 3 on initial load
      getTopRatedMovies(1, 1, 2, 3)
        .then((res) => {
          // Limit to 51 movies (17 rows of 3) to remove the bottom 3 rows (from 60 movies / 20 rows)
          setPopularMovies((res.movies || []).slice(0, 51));
          setPopularLoading(false);
          setPopularPageOffset(0);
        })
        .catch((err) => {
          setPopularError('Failed to load top-rated movies.');
          setPopularLoading(false);
        });
    }
    // If we have movies or cache, just keep showing them - don't refetch
  }, [activeTab]);

  // Handle pull-to-refresh for discover tab
  const handleRefreshDiscover = async () => {
    setPopularRefreshing(true);
    setPopularError(null);
    
    // Fetch next set of pages (4, 5, 6, then 7, 8, 9, etc.)
    const nextOffset = popularPageOffset + 3;
    const page1 = nextOffset + 1;
    const page2 = nextOffset + 2;
    const page3 = nextOffset + 3;
    
    try {
      const res = await getTopRatedMovies(1, page1, page2, page3);
      // Filter out movies that were previously double-tapped
      const filteredMovies = (res.movies || []).filter(m => !discoverTappedMovies.has(m.id.toString()));
      // Limit to 51 movies (17 rows of 3) to remove the bottom 3 rows
      setPopularMovies(filteredMovies.slice(0, 51));
      setPopularPageOffset(nextOffset);
    } catch (err) {
      setPopularError('Failed to refresh movies.');
    } finally {
      setPopularRefreshing(false);
    }
  };

  // Fetch trending movies when Tab 1 is active
  useEffect(() => {
    if (activeTab !== 1) return;
    setTrendingLoading(true);
    setTrendingError(null);
    getTrendingMovies('week', 1)
      .then((res) => {
        setTrendingMovies(res.movies || []);
        setTrendingLoading(false);
      })
      .catch((err) => {
        setTrendingError('Failed to load trending movies.');
        setTrendingLoading(false);
      });
  }, [activeTab]);

  // Fetch movies for For You tab (Tab 2) - using upcoming movies (only unreleased)
  useEffect(() => {
    if (activeTab !== 2) return;
    if (forYouMovies.length > 0) return; // Don't refetch if already loaded
    
    setForYouLoading(true);
    setForYouError(null);
    
    // Fetch multiple pages to get all unreleased movies
    Promise.all([
      getUpcomingMovies(1),
      getUpcomingMovies(2),
      getUpcomingMovies(3),
      getUpcomingMovies(4),
      getUpcomingMovies(5),
      getUpcomingMovies(6),
      getUpcomingMovies(7),
      getUpcomingMovies(8),
      getUpcomingMovies(9),
      getUpcomingMovies(10)
    ])
      .then(([page1, page2, page3, page4, page5, page6, page7, page8, page9, page10]) => {
        // Combine all movies from all pages
        const allMovies = [
          ...page1.movies, 
          ...page2.movies, 
          ...page3.movies, 
          ...page4.movies, 
          ...page5.movies,
          ...page6.movies,
          ...page7.movies,
          ...page8.movies,
          ...page9.movies,
          ...page10.movies
        ];
        
        // Filter to only show movies that haven't been released yet (tomorrow and later, not today)
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Set to start of day for accurate comparison
        
        const unreleasedMovies = allMovies.filter((movie) => {
          // If no release date, exclude it (we need a date to verify it's unreleased)
          if (!movie.releaseDate) {
            return false;
          }
          
          // Parse the release date - handle both string and Date formats
          const releaseDate = new Date(movie.releaseDate);
          
          // Check if date is valid
          if (isNaN(releaseDate.getTime())) {
            return false; // Exclude movies with invalid dates
          }
          
          releaseDate.setHours(0, 0, 0, 0);
          
          // Only include movies with release date AFTER today (tomorrow and later)
          // Use > (not >=) to exclude movies releasing today
          const isUnreleased = releaseDate > today;
          
          return isUnreleased;
        });
        
        // Limit to 15 movies (5 rows in 3-column grid)
        const limitedMovies = unreleasedMovies.slice(0, 15);
        
        console.log('Upcoming movies filtered:', {
          totalFetched: allMovies.length,
          unreleased: unreleasedMovies.length,
          displayed: limitedMovies.length
        });
        
        setForYouMovies(limitedMovies);
        setForYouLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching upcoming movies:', err);
        setForYouError('Failed to load movies.');
        setForYouLoading(false);
      });
  }, [activeTab]);

  // Clear error when switching away from For You tab
  useEffect(() => {
    if (activeTab === 2) {
      // For You tab is blank, clear any errors
      setPopularError(null);
    } else if (activeTab === 0) {
      // When switching to Discover tab, clear error if we have movies
      if (popularMovies.length > 0) {
        setPopularError(null);
      }
    }
  }, [activeTab]);

  // Onboarding notification logic
  useEffect(() => {
    // Wait for user profile to finish loading
    if (loading || !userProfile) {
      console.log('⏳ Waiting for user profile to load...');
      return;
    }

    // Only show notification for new users who have just completed onboarding
    const hasWatchedMovies = userProfile.watchedMovies && userProfile.watchedMovies.length > 0;
    const isNewUser = userProfile.joinDate && 
      new Date(userProfile.joinDate).getTime() > Date.now() - (24 * 60 * 60 * 1000); // Within last 24 hours
    
    console.log('🔍 Onboarding Notification Debug:', {
      hasWatchedMovies,
      watchedMoviesCount: userProfile.watchedMovies?.length || 0,
      isNewUser,
      joinDate: userProfile.joinDate,
      activeTab,
      userProfileExists: !!userProfile,
      userProfileLoading: loading
    });
    
    // Show immediately for new users who have completed onboarding (have watched movies)
    if (isNewUser && hasWatchedMovies) {
      console.log('✅ Showing onboarding notification for new user');
      // Show onboarding notification after a short delay
      const timer = setTimeout(() => {
        setShowOnboardingNotification(true);
      }, 1000);
      
      return () => clearTimeout(timer);
    } else {
      console.log('❌ Not showing onboarding notification:', {
        reason: !isNewUser ? 'Not a new user' : !hasWatchedMovies ? 'No watched movies' : 'Unknown'
      });
    }
  }, [userProfile, loading]);

  // Popular movies by year categories
  const popularYearRows = [
    { name: 'Animation Excellence', year: 2023, isAnimation: true },
    { name: 'Horror Hits', year: 2022, isHorror: true },
  ];

  // Historical Epic genre IDs: History (36) + Drama (18)
  const historicalEpicGenres = [36, 18]; // History + Drama
  
  // Animation genre ID: Animation (16)
  const animationGenreId = 16; // Animation
  
  // Horror genre ID: Horror (27)
  const horrorGenreId = 27; // Horror
  
  // Documentary genre ID: Documentary (99)
  const documentaryGenreId = 99; // Documentary
  
  // Family genre ID: Family (10751)
  const familyGenreId = 10751; // Family
  
  // Comedy genre ID: Comedy (35)
  const comedyGenreId = 35; // Comedy

  // Fetch popular movies by year
  const fetchPopularMoviesByYear = async (year: number, yearName: string, isAnimation?: boolean, isHorror?: boolean) => {
    try {
      setPopularByYearLoading(prev => ({ ...prev, [yearName]: true }));
      
      if (isAnimation) {
        console.log('Fetching animation movies with genre:', animationGenreId);
        // Fetch animation movies
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_genres=${animationGenreId}&sort_by=popularity.desc&vote_average.gte=7&vote_count.gte=200&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting animation movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (isHorror) {
        console.log('Fetching horror movies with genre:', horrorGenreId);
        // Fetch horror movies
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_genres=${horrorGenreId}&sort_by=popularity.desc&vote_average.gte=6&vote_count.gte=500&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting horror movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isDocumentary - removed
        console.log('Fetching documentary movies with genre:', documentaryGenreId);
        // Fetch documentary movies
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_genres=${documentaryGenreId}&sort_by=popularity.desc&vote_average.gte=7.5&vote_count.gte=500&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting documentary movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isCriticallyAcclaimed - removed
        console.log('Fetching critically acclaimed movies');
        // Fetch critically acclaimed movies (all genres, high rating)
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&sort_by=vote_average.desc&vote_average.gte=8&vote_count.gte=1000&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting critically acclaimed movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isNewAndNoteworthy - removed
        console.log('Fetching new & noteworthy movies');
        // Calculate date 12 months ago
        const twelveMonthsAgo = new Date();
        twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
        const twelveMonthsAgoStr = twelveMonthsAgo.toISOString().split('T')[0]; // YYYY-MM-DD format
        
        // Fetch new & noteworthy movies (released in last 12 months)
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&primary_release_date.gte=${twelveMonthsAgoStr}&sort_by=release_date.desc&vote_average.gte=6&vote_count.gte=500&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting new & noteworthy movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isEpicMarathons - removed
        console.log('Fetching epic marathon movies');
        // Fetch epic marathon movies (over 150 minutes runtime)
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_runtime.gte=150&vote_average.gte=7&vote_count.gte=500&sort_by=popularity.desc&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting epic marathon movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isFamilyFavorites - removed
        console.log('Fetching family favorite movies');
        // Fetch family favorite movies
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_genres=${familyGenreId}&sort_by=vote_average.desc&vote_average.gte=6&vote_count.gte=500&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting family favorite movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else if (false) { // isLaughOutLoud - removed
        console.log('Fetching laugh out loud movies');
        // Fetch comedy movies
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&with_genres=${comedyGenreId}&sort_by=popularity.desc&vote_average.gte=6&vote_count.gte=500&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          console.log('Setting laugh out loud movies:', moviesWithDirectors.map(m => m.title));
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      } else {
        // Use discover endpoint with year filter
        const url = `${ENV.TMDB_BASE_URL}/discover/movie?api_key=${ENV.TMDB_API_KEY}&primary_release_year=${year}&sort_by=popularity.desc&vote_average.gte=6&vote_count.gte=100&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.results) {
          // Fetch director information for each movie
          const moviesWithDirectors = await Promise.all(
            data.results.slice(0, 6).map(async (movie: any) => {
              try {
                // Get movie credits to find director
                const creditsResponse = await fetch(`${ENV.TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${ENV.TMDB_API_KEY}`);
                const creditsData = await creditsResponse.json();
                
                // Find director from crew
                const director = creditsData.crew?.find((person: any) => person.job === 'Director')?.name || 'Unknown Director';
                
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: director,
                  runtime: movie.runtime || 0,
                };
              } catch (error) {
                console.error(`Error fetching credits for movie ${movie.id}:`, error);
                return {
                  id: movie.id.toString(),
                  title: movie.title,
                  year: movie.release_date?.split('-')[0] || year.toString(),
                  poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
                  rating: null,
                  genre: movie.genre_ids || [],
                  director: 'Unknown Director',
                  runtime: movie.runtime || 0,
                };
              }
            })
          );
          
          setPopularByYearData(prev => ({ ...prev, [yearName]: moviesWithDirectors }));
        }
      }
    } catch (error) {
      console.error(`Error fetching popular movies for ${year}:`, error);
    } finally {
      setPopularByYearLoading(prev => ({ ...prev, [yearName]: false }));
    }
  };

  // Fetch all popular movies by year when Tab 2 is active
  useEffect(() => {
    if (activeTab === 2) {
      // Clear existing data first
      setPopularByYearData({});
                      popularYearRows.forEach(yearRow => {
                  fetchPopularMoviesByYear(yearRow.year, yearRow.name, yearRow.isAnimation, yearRow.isHorror);
                });
    }
  }, [activeTab]);

  // Local state for watched/saved toggles (mocked per post)
  const [watchedMap, setWatchedMap] = React.useState<{ [id: string]: boolean }>({});
  const [savedMap, setSavedMap] = React.useState<{ [id: string]: boolean }>({});
  const [socialFeed, setSocialFeed] = React.useState(getUserActivities());

  // Helper functions to check if a movie is watched or saved
  const isMovieWatched = (movieId: string) => {
    return library.some(movie => movie.id === movieId && movie.isWatched);
  };

  const isMovieSaved = (movieId: string) => {
    return library.some(movie => movie.id === movieId && !movie.isWatched);
  };

  // Helper functions to get movie rating and recommendation
  const getMovieRating = (movieId: string) => {
    const movie = library.find(movie => movie.id === movieId);
    return movie?.rating || null;
  };

  const getMovieRecommendation = (movieId: string) => {
    const movie = library.find(movie => movie.id === movieId);
    return movie?.wouldRecommend || null;
  };

  // Icon mapping functions
  const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked' | null) => {
    switch (rating) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
    }
  };

  const getRecommendationIcon = (wouldRecommend: 'loved' | 'liked' | 'disliked' | null) => {
    switch (wouldRecommend) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
    }
  };

  // Double-tap handler refs - track last tap time and movie ID
  const lastTapRef = useRef<{ time: number; movieId: string | null }>({ time: 0, movieId: null });
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Animation state for double-tap feedback (Instagram-style)
  const [doubleTapAnimation, setDoubleTapAnimation] = useState<{
    visible: boolean;
    x: number;
    y: number;
    movieId: string;
    isWatching: boolean;
  } | null>(null);
  const doubleTapAnimValue = useRef(new Animated.Value(0)).current;

  // Trigger Instagram-style double-tap animation
  const triggerDoubleTapAnimation = (x: number, y: number, movieId: string, isWatching: boolean) => {
    // Center the animation on the poster (Instagram-style)
    // x and y are percentages, convert to center position
    setDoubleTapAnimation({ visible: true, x: 50, y: 50, movieId, isWatching });
    
    // Reset animation value
    doubleTapAnimValue.setValue(0);
    
    // Animate: scale up then fade out (Instagram-style)
    Animated.sequence([
      Animated.spring(doubleTapAnimValue, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(doubleTapAnimValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setDoubleTapAnimation(null);
    });
  };

  // Helper function to check if a movie is unreleased
  const isMovieUnreleased = (movie: Movie): boolean => {
    if (!movie.releaseDate) return false;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const releaseDate = new Date(movie.releaseDate);
    if (isNaN(releaseDate.getTime())) return false;
    
    releaseDate.setHours(0, 0, 0, 0);
    
    // Movie is unreleased if release date is after today
    return releaseDate > today;
  };

  // Handle double-tap to mark movie as watched
  const handleDoubleTap = (movie: Movie, event?: any) => {
    const movieId = movie.id.toString();
    const now = Date.now();
    const lastTap = lastTapRef.current;

    // Get tap location for animation (center of poster as default, like Instagram)
    // For Instagram-style, we'll center it on the poster for a cleaner look
    let tapX = 50; // Center horizontally (percentage-based, will be converted)
    let tapY = 50; // Center vertically
    
    // Try to get actual tap location if available
    if (event?.nativeEvent) {
      const locationX = event.nativeEvent.locationX;
      const locationY = event.nativeEvent.pageY;
      if (locationX !== undefined && locationY !== undefined) {
        // Get the poster dimensions to calculate center
        // For now, use center position which looks better
        tapX = 50;
        tapY = 50;
      }
    }

    // Clear any pending single tap timeout
    if (tapTimeoutRef.current) {
      clearTimeout(tapTimeoutRef.current);
      tapTimeoutRef.current = null;
    }

    // Check if this is a double tap (same movie, within 300ms)
    if (lastTap.movieId === movieId && (now - lastTap.time) < 300) {
      // Check if movie is unreleased - prevent marking as watched
      if (isMovieUnreleased(movie)) {
        // Movie hasn't been released yet - don't allow marking as watched
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        // Reset tap tracker
        lastTapRef.current = { time: 0, movieId: null };
        return;
      }
      // Double tap detected - toggle watched status
      const wasWatched = isMovieWatched(movieId);
      
      if (wasWatched) {
        // Already watched - remove from library (unwatch)
        removeFromLibrary(movieId);
        // Haptic feedback for unwatch
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        // Show animation (unwatch - could use different icon)
        triggerDoubleTapAnimation(tapX, tapY, movieId, false);
      } else {
        // Not watched - mark as watched
        // Extract year properly
        let yearValue = '';
        if (movie.year) {
          yearValue = movie.year.toString();
        } else if (movie.releaseDate) {
          yearValue = movie.releaseDate.slice(0, 4);
        } else if ((movie as any).release_date) {
          yearValue = (movie as any).release_date.slice(0, 4);
        } else {
          yearValue = 'N/A';
        }

        // Format runtime properly - keep numbers as numbers, format strings
        let formattedRuntime: string | number = formatRuntimeForStorage(movie.runtime);
        
        // If runtime is missing, fetch it asynchronously and update the library entry
        const addMovieToLibrary = async () => {
          // If runtime is missing, try to fetch it
          if (!formattedRuntime || formattedRuntime === '') {
            try {
              const movieDetails = await getMovieDetails(movieId);
              formattedRuntime = formatRuntimeForStorage(movieDetails.runtime);
            } catch (error) {
              console.error('Error fetching runtime for movie:', error);
              // Keep empty string if fetch fails
            }
          }
          
          // Add to library as watched (no date)
          addToLibrary({
            id: movieId,
            title: movie.title,
            year: parseInt(yearValue) || 0,
            director: movie.director || '',
            poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
            genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : (movie.genre || ''),
            runtime: formattedRuntime,
            dateAdded: new Date().toISOString(),
            isWatched: true,
            watchStatus: 'watched',
            watchedDates: ['No Date'], // No date for double-tap quick log
          });
        };
        
        // Add movie immediately (runtime will be updated if fetched)
        addMovieToLibrary();

        // Haptic feedback for watch
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        // Show animation (watch - checkmark)
        triggerDoubleTapAnimation(tapX, tapY, movieId, true);
      }
      
      // If on discover tab, track that this movie was double-tapped (for filtering on refresh)
      if (activeTab === 0) {
        setDiscoverTappedMovies(prev => new Set([...prev, movieId]));
      }
      
      // Reset the tap tracker
      lastTapRef.current = { time: 0, movieId: null };
    } else {
      // First tap - store time and movie ID, then wait for potential second tap
      lastTapRef.current = { time: now, movieId: movieId };
      
      // Set timeout to handle single tap if no second tap comes
      tapTimeoutRef.current = setTimeout(() => {
        // Single tap confirmed - open details page
        if (typeof onPressMovie === 'function') {
          onPressMovie(movie);
        }
        lastTapRef.current = { time: 0, movieId: null };
        tapTimeoutRef.current = null;
      }, 300);
    }
  };

  // Refresh the user activities when the friends tab is active
  useEffect(() => {
    if (activeTab === 2) {
      const currentFeed = getUserActivities();
      console.log('🎬 User Activities: Friends tab active, feed length:', currentFeed.length);
      setSocialFeed(currentFeed);
    }
  }, [activeTab]);

  // Notify parent component when feed tab changes
  useEffect(() => {
    if (onFeedTabChange) {
      onFeedTabChange(activeTab);
    }
  }, [activeTab, onFeedTabChange]);

  // Sync activeTab when initialActiveTab prop changes
  useEffect(() => {
    if (initialActiveTab !== undefined) {
      setActiveTab(initialActiveTab);
    }
  }, [initialActiveTab]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current) {
        clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);



  const toggleWatched = (id: string) => {
    setWatchedMap(prev => ({ ...prev, [id]: !prev[id] }));
  };
  const toggleSaved = (id: string) => {
    setSavedMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const renderDiscoverMovieResult = ({ item }: { item: Movie }) => (
    <TouchableOpacity 
      style={styles.trendingGridItem}
      activeOpacity={0.8}
      onPress={() => {
        if (typeof onPressMovie === 'function') {
          onPressMovie(item);
        }
      }}
    >
      <Image 
        source={{ uri: (getImageUrl ? getImageUrl(item.poster, IMAGE_SIZES.poster?.medium || 'w342') : item.poster) || undefined }} 
        style={styles.trendingGridPoster} 
      />
      <View style={styles.trendingGridInfo}>
        <Text style={styles.trendingGridTitle} numberOfLines={1} ellipsizeMode="tail">{item.title}</Text>
      </View>
    </TouchableOpacity>
  );

  // Pull-to-refresh state and handler for Tab 3
  const [feedRefreshing, setFeedRefreshing] = React.useState(false);
  const onFeedRefresh = React.useCallback(() => {
    console.log('🔄 Pull-to-refresh triggered on friends tab');
    setFeedRefreshing(true);
    setTimeout(() => {
      console.log('✅ Refresh completed');
      setFeedRefreshing(false);
    }, 2000); // Increased to 2 seconds to make it more visible
  }, []);

  const renderFeedSeparator = () => (
    <View style={{ height: 1, backgroundColor: '#181818', marginHorizontal: 14 }} />
  );

  const scrollX = useRef(new Animated.Value(0)).current;
  const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

    return (
    <View style={styles.container}>
      {/* Dimmed overlay when notification is active */}
      {showOnboardingNotification && (
        <View style={styles.dimmedOverlay} />
      )}
      
      {/* Onboarding Notification */}
      <OnboardingNotification
        key={showOnboardingNotification ? 'show' : 'hide'}
        isVisible={showOnboardingNotification}
        onClose={() => setShowOnboardingNotification(false)}
        watchedCount={userProfile?.watchedMovies?.length || 0}
      />
      

      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>thefilmzone</Text>

        

        
        <TouchableOpacity 
          style={styles.headerPlusButton}
          activeOpacity={0.7}
          onPress={() => {
            // Same action as the log button in bottom navigation
            if (onTabPress) {
              onTabPress('plus');
            }
          }}
        >
          <Ionicons name="add" size={30} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        {TABS.map((tab, idx) => (
        <TouchableOpacity 
            key={tab}
            style={[styles.tab, activeTab === idx && styles.tabActive]}
            onPress={() => setActiveTab(idx)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === idx && styles.tabTextActive]}>{tab}</Text>
        </TouchableOpacity>
        ))}
        </View>
        
      {/* Feed Content */}
      {activeTab === 0 ? (
        <FlatList
          style={styles.feedContent}
          contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 24, paddingBottom: 24 }}
          data={popularMovies}
          keyExtractor={(item) => item.id}
          numColumns={3}
          key={'popular-3col'}
          showsVerticalScrollIndicator={true}
          ListHeaderComponent={
            <>
              {popularLoading && <ActivityIndicator color="#4a90e2" style={{ marginVertical: 24 }} />}
              {popularError && <Text style={{ color: '#FF6B6B', textAlign: 'center', marginVertical: 12 }}>{popularError}</Text>}
            </>
          }
          ListEmptyComponent={
            popularLoading ? null : (
              <View style={{ paddingVertical: 24 }}>
                <Text style={{ color: '#888', textAlign: 'center' }}>No movies found</Text>
              </View>
            )
          }
          refreshControl={
            <RefreshControl
              refreshing={popularRefreshing}
              onRefresh={handleRefreshDiscover}
              tintColor="#999"
              colors={["#999"]}
              progressBackgroundColor="#1a1a1a"
              size="large"
            />
          }
          renderItem={({ item, index }) => (
            <TouchableOpacity 
                    style={styles.trendingGridItem}
                    activeOpacity={0.8}
                    onPress={(e) => handleDoubleTap(item, e)}
                  >
                    <Image source={{ uri: item.poster }} style={styles.trendingGridPoster} />
                    {/* Instagram-style double-tap animation overlay */}
                    {doubleTapAnimation && doubleTapAnimation.movieId === item.id.toString() && (
                      <Animated.View
                        style={[
                          styles.doubleTapOverlay,
                          {
                            left: '50%',
                            top: '50%',
                            marginLeft: -30,
                            marginTop: -30,
                            opacity: doubleTapAnimValue,
                            transform: [
                              {
                                scale: doubleTapAnimValue.interpolate({
                                  inputRange: [0, 0.5, 1],
                                  outputRange: [0, 1.2, 1],
                                }),
                              },
                            ],
                          },
                        ]}
                        pointerEvents="none"
                      >
                        <Ionicons
                          name={doubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                          size={60}
                          color="#fff"
                          style={{
                            textShadowColor: 'rgba(0, 0, 0, 0.8)',
                            textShadowOffset: { width: 0, height: 2 },
                            textShadowRadius: 4,
                          }}
                        />
                      </Animated.View>
                    )}
                    
                    {/* Rating icons */}
                    <View style={styles.trendingGridTopIcons}>
                      {/* Saved icon */}
                      {isMovieSaved(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="bookmark" size={14} color="#fff" />
            </View>
          )}
                      
                      {/* Checkmark icon for watched movies - show if watched (even without rating) */}
                      {isMovieWatched(item.id) && !getMovieRating(item.id) && !getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        </View>
                      )}
                      
                      {/* Rating icon for watched movies - only show if different from recommendation */}
                      {isMovieWatched(item.id) && getMovieRating(item.id) && 
                       getMovieRating(item.id) !== getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRatingIcon(getMovieRating(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                      
                      {/* Recommendation icon for watched movies - show if exists */}
                      {isMovieWatched(item.id) && getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRecommendationIcon(getMovieRecommendation(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.trendingGridInfo}>
                      <Text style={styles.trendingGridTitle} numberOfLines={1} ellipsizeMode="tail">{item.title}</Text>
                      {item.director && <Text style={styles.trendingGridDirector} numberOfLines={1}>{item.director}</Text>}
                    </View>
                  </TouchableOpacity>
                )}
        />
      ) : activeTab === 1 ? (
        <ScrollView 
          style={styles.feedContent} 
          contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 24, paddingBottom: 24, flexGrow: 1 }}
          showsVerticalScrollIndicator={true}
          bounces={true}
          alwaysBounceVertical={true}
        >
        {activeTab === 1 && (
            <View style={{ marginBottom: 32 }}>
              {trendingLoading && <ActivityIndicator color="#4a90e2" style={{ marginVertical: 24 }} />}
              {trendingError && <Text style={{ color: '#FF6B6B', textAlign: 'center', marginVertical: 12 }}>{trendingError}</Text>}
              {!trendingLoading && !trendingError && trendingMovies.length > 0 && (
                <FlatList
                  data={trendingMovies}
                  keyExtractor={(item) => item.id}
                  numColumns={3}
                  key={'trending-3col'}
                  showsVerticalScrollIndicator={false}
                  scrollEnabled={false}
                  contentContainerStyle={styles.trendingGridContainer}
                  renderItem={({ item, index }) => (
            <TouchableOpacity 
                    style={styles.trendingGridItem}
                    activeOpacity={0.8}
                    onPress={(e) => handleDoubleTap(item, e)}
                  >
                    <Image source={{ uri: item.poster }} style={styles.trendingGridPoster} />
                    
                    {/* Trending ranking number badge - top left */}
                    <View style={styles.trendingNumberBadge}>
                      <Text style={styles.trendingNumberText}>#{index + 1}</Text>
                    </View>
                    
                    {/* Instagram-style double-tap animation overlay */}
                    {doubleTapAnimation && doubleTapAnimation.movieId === item.id.toString() && (
                      <Animated.View
                        style={[
                          styles.doubleTapOverlay,
                          {
                            left: '50%',
                            top: '50%',
                            marginLeft: -30,
                            marginTop: -30,
                            opacity: doubleTapAnimValue,
                            transform: [
                              {
                                scale: doubleTapAnimValue.interpolate({
                                  inputRange: [0, 0.5, 1],
                                  outputRange: [0, 1.2, 1],
                                }),
                              },
                            ],
                          },
                        ]}
                        pointerEvents="none"
                      >
                        <Ionicons
                          name={doubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                          size={60}
                          color="#fff"
                          style={{
                            textShadowColor: 'rgba(0, 0, 0, 0.8)',
                            textShadowOffset: { width: 0, height: 2 },
                            textShadowRadius: 4,
                          }}
                        />
                      </Animated.View>
                    )}
                    
                    {/* Rating icons */}
                    <View style={styles.trendingGridTopIcons}>
                      {/* Saved icon */}
                      {isMovieSaved(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="bookmark" size={14} color="#fff" />
                        </View>
                      )}
                      
                      {/* Checkmark icon for watched movies - show if watched (even without rating) */}
                      {isMovieWatched(item.id) && !getMovieRating(item.id) && !getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        </View>
                      )}
                      
                      {/* Rating icon for watched movies - only show if different from recommendation */}
                      {isMovieWatched(item.id) && getMovieRating(item.id) && 
                       getMovieRating(item.id) !== getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRatingIcon(getMovieRating(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                      
                      {/* Recommendation icon for watched movies - show if exists */}
                      {isMovieWatched(item.id) && getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRecommendationIcon(getMovieRecommendation(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.trendingGridInfo}>
                      <Text style={styles.trendingGridTitle} numberOfLines={1} ellipsizeMode="tail">{item.title}</Text>
                      {item.director && <Text style={styles.trendingGridDirector} numberOfLines={1}>{item.director}</Text>}
            </View>
          </TouchableOpacity>
                )}
              />
        )}
        </View>
            )}
        </ScrollView>
      ) : null}

      {activeTab === 2 && (
        <ScrollView 
          style={styles.feedContent} 
          contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 24, paddingBottom: 24, flexGrow: 1 }}
          showsVerticalScrollIndicator={true}
          bounces={true}
          alwaysBounceVertical={true}
        >
          <View style={{ marginBottom: 32 }}>
            {forYouLoading && (
              <ActivityIndicator size="large" color="#fff" style={{ marginVertical: 24 }} />
            )}
            {forYouError && (
              <Text style={{ color: '#FF6B6B', textAlign: 'center', marginVertical: 12 }}>{forYouError}</Text>
            )}
            {!forYouLoading && !forYouError && forYouMovies.length > 0 && (
              <FlatList
                data={forYouMovies}
                keyExtractor={(item) => item.id}
                numColumns={3}
                key={'foryou-3col'}
                showsVerticalScrollIndicator={false}
                scrollEnabled={false}
                contentContainerStyle={styles.trendingGridContainer}
                renderItem={({ item, index }) => (
                        <TouchableOpacity 
                    style={styles.trendingGridItem}
                    activeOpacity={0.8}
                    onPress={(e) => handleDoubleTap(item, e)}
            >
                    <Image source={{ uri: item.poster }} style={styles.trendingGridPoster} />
                    
                    {/* Release date badge - top left */}
                    {item.releaseDate && (() => {
                      const releaseDate = new Date(item.releaseDate);
                      const formattedDate = releaseDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                      return (
                        <View style={styles.trendingNumberBadge}>
                          <Text style={styles.trendingNumberText}>{formattedDate}</Text>
                        </View>
                      );
                    })()}
                    
                    {/* Instagram-style double-tap animation overlay */}
                    {doubleTapAnimation && doubleTapAnimation.movieId === item.id.toString() && (
                      <Animated.View
                        style={[
                          styles.doubleTapOverlay,
                          {
                            left: '50%',
                            top: '50%',
                            marginLeft: -30,
                            marginTop: -30,
                            opacity: doubleTapAnimValue,
                            transform: [
                              {
                                scale: doubleTapAnimValue.interpolate({
                                  inputRange: [0, 0.5, 1],
                                  outputRange: [0, 1.2, 1],
                                }),
                              },
                            ],
                          },
                        ]}
                        pointerEvents="none"
                      >
                        <Ionicons
                          name={doubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                          size={60}
                          color="#fff"
                          style={{
                            textShadowColor: 'rgba(0, 0, 0, 0.8)',
                            textShadowOffset: { width: 0, height: 2 },
                            textShadowRadius: 4,
                          }}
                        />
                      </Animated.View>
                    )}
                    
                    {/* Rating icons */}
                    <View style={styles.trendingGridTopIcons}>
                      {/* Saved icon */}
                      {isMovieSaved(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="bookmark" size={14} color="#fff" />
                        </View>
                      )}
                      
                      {/* Checkmark icon for watched movies - show if watched (even without rating) */}
                      {isMovieWatched(item.id) && !getMovieRating(item.id) && !getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        </View>
                      )}
                      
                      {/* Rating icon for watched movies - only show if different from recommendation */}
                      {isMovieWatched(item.id) && getMovieRating(item.id) && 
                       getMovieRating(item.id) !== getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRatingIcon(getMovieRating(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                      
                      {/* Recommendation icon for watched movies - show if exists */}
                      {isMovieWatched(item.id) && getMovieRecommendation(item.id) && (
                        <View style={styles.trendingStatusIconContainer}>
                          <Ionicons 
                            name={getRecommendationIcon(getMovieRecommendation(item.id))} 
                            size={14} 
                            color="#fff" 
                          />
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.trendingGridInfo}>
                      <Text style={styles.trendingGridTitle} numberOfLines={1} ellipsizeMode="tail">{item.title}</Text>
                      {item.director && <Text style={styles.trendingGridDirector} numberOfLines={1}>{item.director}</Text>}
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </ScrollView>
      )}

      {/* Recommendation Modal */}
      <RecommendationModal
        isVisible={showRecommendationModal}
        onClose={() => setShowRecommendationModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingTop: 70,
    paddingBottom: 24,
    paddingHorizontal: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  headerPlusButton: {
    position: 'absolute',
    right: 16,
    top: 70,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },


  dimmedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 999,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  tabActive: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  tabText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  tabTextActive: {
    color: '#fff',
  },
  feedContent: {
    flex: 1,
    backgroundColor: '#000',
  },
  placeholderText: {
    color: '#888',
    fontSize: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 40,
  },
  // Category styles for For You tab
  categoryContainer: {
    marginBottom: 32,
  },
  categoryHeader: {
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  categoryTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  horizontalListContainer: {
    paddingHorizontal: 8,
  },
  // Placeholder styles for Best On
  placeholderPoster: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderOutline: {
    width: '100%',
    height: '100%',
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
    borderRadius: 10,
    backgroundColor: '#000',
  },
  placeholderTitle: {
    color: '#666',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  placeholderDirector: {
    color: '#444',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },
  trendingHeader: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    fontFamily: 'monospace',
    marginLeft: 16,
  },
  trendingGridContainer: {
    gap: 0,
    paddingBottom: 8,
    paddingHorizontal: 0,
  },
  trendingGridItem: {
    flex: 1,
    marginHorizontal: 4,
    marginVertical: 8,
    alignItems: 'flex-start',
    maxWidth: '32%',
  },
  discoverGridItem: {
    maxWidth: '24%',
  },
  // Social Feed Styles - Twitter-like, text-based, cinematic
  // Reddit-style feed post
  redditPost: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1b',
    marginBottom: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#343536',
    overflow: 'hidden',
  },
  redditVoteSidebar: {
    width: 40,
    backgroundColor: '#161617',
    alignItems: 'center',
    paddingVertical: 8,
    paddingTop: 12,
  },
  redditVoteButton: {
    padding: 4,
  },
  redditVoteCount: {
    color: '#d7dadc',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
    marginVertical: 2,
  },
  redditPostContent: {
    flex: 1,
    padding: 12,
  },
  redditPostHeader: {
    marginBottom: 8,
  },
  redditPostHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  redditAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
    backgroundColor: '#222',
  },
  redditUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  redditUsername: {
    color: '#d7dadc',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  redditTime: {
    color: '#818384',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  redditPostBody: {
    marginBottom: 8,
  },
  redditPostTitle: {
    color: '#d7dadc',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
    lineHeight: 22,
    marginBottom: 8,
  },
  redditBold: {
    fontWeight: '600',
    color: '#fff',
  },
  redditPostMeta: {
    color: '#818384',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  redditMoviesContainer: {
    marginTop: 8,
  },
  redditMoviesContent: {
    flexDirection: 'row',
    gap: 8,
  },
  redditMoviePoster: {
    width: 80,
    height: 120,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#222',
  },
  redditSinglePoster: {
    width: 120,
    height: 180,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#222',
    marginTop: 8,
    position: 'relative',
  },
  redditPosterImage: {
    width: '100%',
    height: '100%',
  },
  redditRatingBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  redditReview: {
    color: '#d7dadc',
    fontSize: 14,
    fontFamily: 'monospace',
    lineHeight: 20,
    marginTop: 12,
  },
  redditActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#343536',
  },
  redditActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  redditActionText: {
    color: '#818384',
    fontSize: 12,
    fontFamily: 'monospace',
    marginLeft: 6,
  },
  feedPost: {
    backgroundColor: '#000',
    marginHorizontal: 0,
    marginTop: 0,
    paddingVertical: 16,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  feedPostHeader: {
    marginBottom: 2,
  },
  feedPostUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedPostAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
    backgroundColor: '#222',
  },
  feedPostUserDetails: {
    flex: 1,
  },
  feedPostUserNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  feedPostUserName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  feedPostUsername: {
    color: '#666',
    fontSize: 15,
    fontFamily: 'monospace',
  },
  feedPostTime: {
    color: '#444',
    fontSize: 15,
    fontFamily: 'monospace',
  },
  feedPostContent: {
    marginTop: 0,
    paddingLeft: 0, // Align with left edge of profile picture
  },
  feedPostActivityText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'monospace',
    lineHeight: 22,
    marginBottom: 8,
  },
  feedPostBold: {
    fontWeight: '600',
    color: '#fff',
  },
  feedPostMovieInfoText: {
    marginBottom: 12,
  },
  feedPostMovieMeta: {
    color: '#666',
    fontSize: 13,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
  feedPostMovieThumbnail: {
    width: 80,
    height: 120,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    position: 'relative',
  },
  feedPostThumbnailImage: {
    width: '100%',
    height: '100%',
  },
  feedPostThumbnailBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedPostMoviesContainer: {
    marginTop: 8,
  },
  feedPostMoviesContent: {
    flexDirection: 'row',
    gap: 8,
  },
  feedPostMovieThumbnailStacked: {
    width: 60,
    height: 90,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
  },
  feedPostThumbnailImageStacked: {
    width: '100%',
    height: '100%',
  },
  feedPostReview: {
    color: '#ccc',
    fontSize: 15,
    fontFamily: 'monospace',
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 12,
  },
  feedPostEngagement: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 280,
    marginTop: 4,
  },
  feedPostEngagementButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  feedPostEngagementText: {
    color: '#666',
    fontSize: 13,
    fontFamily: 'monospace',
    marginLeft: 6,
  },
  trendingGridPoster: {
    width: '100%',
    aspectRatio: 0.66, // slightly wider (was 2/3)
    borderRadius: 7,
    backgroundColor: '#222',
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: '#333',
  },
  doubleTapOverlay: {
    position: 'absolute',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  trendingIconContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
  },
  trendingNumberBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  trendingNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  staffPickStarBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  trendingGridTopIcons: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 4,
  },
  trendingStatusIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  trendingGridInfo: {
    width: '100%',
  },
  trendingGridTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  trendingGridDirector: {
    color: '#888',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },
  trendingStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  trendingStatBox: {
    flex: 0,
    backgroundColor: '#181818',
    borderRadius: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    minWidth: 0,
    minHeight: 0,
  },
  trendingStatValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  trendingStatLabel: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'monospace',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: 'normal',
  },

  activityFeedList: {
    padding: 0,
    paddingBottom: 32,
  },
  tweetCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#232323',
    backgroundColor: 'transparent',
  },
  tweetAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 14,
    backgroundColor: '#222',
  },
  tweetContent: {
    flex: 1,
    justifyContent: 'center',
  },
  tweetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  tweetUser: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
    fontFamily: 'monospace',
    marginRight: 8,
  },
  tweetTimestamp: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  tweetMainText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'monospace',
    marginBottom: 2,
    marginTop: 2,
  },
  tweetAction: {
    color: '#4ECDC4',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  tweetMovieTitle: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
    fontFamily: 'monospace',
  },
  tweetReview: {
    color: '#aaa',
    fontSize: 14,
    fontFamily: 'monospace',
    marginTop: 4,
    fontStyle: 'italic',
  },
  tab2Header: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginLeft: 16,
    marginBottom: 12,
    marginTop: 8,
  },
  genreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 24,
    gap: 8,
  },
  genrePill: {
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 18,
    marginRight: 8,
    backgroundColor: '#181818',
  },
  genrePillSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  genrePillText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  genrePillTextSelected: {
    color: '#181818',
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 24,
    gap: 0,
  },
  genreFullGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 32,
    backgroundColor: '#000',
  },
  genreFullGridButton: {
    width: '31%',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#222',
    borderRadius: 12,
    backgroundColor: '#000',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genreFullGridText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    fontWeight: 'normal',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  quizContainer: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    justifyContent: 'flex-start',
  },
  quizHeader: {
    display: 'none',
  },
  quizGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    marginBottom: 24,
  },
  quizButton: {
    width: '31%',
    height: 54,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#222',
    borderRadius: 12,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  quizButtonText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'monospace',
    fontWeight: 'normal',
    textAlign: 'center',
    letterSpacing: 0.5,
    lineHeight: 18,
  },
  quizNextButton: {
    marginTop: 8,
    alignSelf: 'center',
    backgroundColor: '#222',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 32,
    borderWidth: 1,
    borderColor: '#333',
  },
  quizNextButtonText: {
    color: '#4ECDC4',
    fontSize: 16,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  quizResultsContainer: {
    alignItems: 'center',
    marginTop: 32,
  },
  quizResultsText: {
    color: '#aaa',
    fontSize: 15,
    fontFamily: 'monospace',
    marginTop: 16,
    textAlign: 'center',
  },
  selectedCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    marginLeft: 2,
  },
  selectedCategoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#181818',
    borderWidth: 1.5,
    borderColor: '#222',
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 18,
    marginRight: 8,
  },
  selectedCategoryText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    fontWeight: 'normal',
    marginRight: 8,
  },
  selectedCategoryX: {
    padding: 2,
    marginLeft: 2,
  },
  selectedCategoryXText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  quizButtonSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
    width: '31%',
    height: 54,
    marginBottom: 14,
    borderWidth: 1.5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  quizButtonTextSelected: {
    color: '#181818',
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#232323',
    backgroundColor: 'transparent',
  },
  moviePosterContainer: {
    width: 80,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 16,
    backgroundColor: '#222',
    borderWidth: 1.5,
    borderColor: '#333',
  },
  moviePoster: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  ratingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  ratingText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  movieInfo: {
    flex: 1,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  movieYear: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  movieDirector: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  movieOverview: {
    color: '#aaa',
    fontSize: 13,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  // Poll Styles
  pollContainer: {
    marginHorizontal: 8,
    marginBottom: 16,
  },
  pollBanner: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pollLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pollPosterSmall: {
    width: 40,
    height: 60,
    borderRadius: 4,
  },
  pollRight: {
    alignItems: 'flex-end',
  },
  pollQuestion: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  pollOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    width: '100%',
  },
  pollOption: {
    flex: 1,
    alignItems: 'center',
  },
  pollMoviePoster: {
    width: 140,
    height: 210,
    borderRadius: 8,
    marginBottom: 12,
  },
  pollMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  pollVS: {
    paddingHorizontal: 20,
  },
  pollVSText: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  pollStatsText: {
    color: '#888',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  // Genre Row Styles - Matching the main grid style
  genreRowItemContainer: {
    width: 120, // Same as For You block
    marginRight: 12,
  },
  genreRowItem: {
    width: '100%',
    aspectRatio: 0.66, // Same aspect ratio as main grid
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#181818',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#333',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  genreRowPoster: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  genreRowTopIcons: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 4,
  },
  genreRowStatusIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  genreRowInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 8,
  },
  genreRowTextContainer: {
    marginTop: 8,
  },
  genreRowTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  genreRowDirector: {
    color: '#888',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },
  genreRowRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  genreRowRatingText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginLeft: 4,
  },
  saveInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  saveDateText: {
    color: '#888',
    fontSize: 11,
    fontFamily: 'monospace',
    textAlign: 'left',
  },
  // Surprise Me styles
  surpriseMeContainer: {
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  surpriseMeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  surpriseMeSubtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  surpriseMeButton: {
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#333',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  // Spotify-style genre grid
  genreSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
    paddingHorizontal: 8,
    fontFamily: 'monospace',
  },
  spotifyGenreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    gap: 8,
  },
  spotifyGenreCard: {
    width: '48%',
    height: 100,
    borderRadius: 8,
    padding: 16,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  spotifyGenreName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  surpriseMeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  savedIconContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },

}); 

export { FeedScreen }; 