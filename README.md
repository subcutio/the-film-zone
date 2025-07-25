# MovieTwitter 🎬

A Twitter-like social platform specifically designed for movie enthusiasts to share reviews, discuss films, and connect with fellow cinephiles.

## Features

### 🎥 Movie-Centric Posts
- **Movie Cards**: Each post includes movie information (title, director, year, genre, runtime)
- **User Ratings**: 5-star rating system for personal movie ratings
- **Spoiler Protection**: Built-in spoiler alerts with tap-to-reveal functionality
- **Movie Metadata**: Display of IMDb-style ratings and movie details

### 👥 Social Features
- **Like/Unlike**: Heart posts to show appreciation
- **Retweet**: Share posts with your followers
- **Reply**: Engage in conversations about movies
- **Bookmark**: Save posts for later reading
- **Share**: Share posts externally

### 🎨 Modern UI/UX
- **Dark Theme**: Sleek dark interface perfect for movie watching
- **Responsive Design**: Optimized for mobile viewing
- **Interactive Elements**: Smooth animations and feedback
- **Professional Typography**: Clean, readable text hierarchy

### 🔍 Navigation
- **Home Feed**: Main timeline of movie posts
- **Explore**: Discover new movies and users (coming soon)
- **Notifications**: Stay updated on interactions (coming soon)
- **Profile**: Personal movie collection and stats (coming soon)

## TMDB API Integration

This app uses The Movie Database (TMDB) API to provide real movie data.

### Setup Instructions

1. **Get TMDB API Key**:
   - Go to [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)
   - Create an account and request an API key
   - You'll receive both a `v3` API key and a `v4` access token

2. **Configure API Key**:
   - Open `src/config/env.ts`
   - Replace `YOUR_TMDB_API_KEY_HERE` with your actual API key
   - Optionally add your access token for v4 API features

3. **Enable/Disable API**:
   - Set `ENABLE_REAL_API: true` to use real TMDB data
   - Set `ENABLE_REAL_API: false` to use mock data for development

### API Features

- **Movie Search**: Search for movies by title, director, or genre
- **Trending Movies**: Get currently trending movies
- **Movie Details**: Full movie information including cast and crew
- **Movie Recommendations**: Get similar movies
- **Person Search**: Search for actors and directors
- **Popular/Top Rated**: Get popular and top-rated movies
- **Upcoming Movies**: Get upcoming releases

### Usage Examples

```typescript
// Search for movies
import { useSearchMovies } from '../hooks/useApi';

const { data, loading, error, refetch } = useSearchMovies('Inception', 1);

// Get trending movies
import { useTrendingMovies } from '../hooks/useApi';

const { data, loading, error } = useTrendingMovies('week', 1);

// Get movie details
import { useMovieDetails } from '../hooks/useApi';

const { data, loading, error } = useMovieDetails('27205'); // Inception movie ID
```

## Screenshots

The app features:
- Movie post cards with poster images
- User profiles with verification badges
- Interactive action buttons (like, retweet, reply, bookmark, share)
- Spoiler protection system
- Star rating display
- Modern dark theme design

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MovieTwitter
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure TMDB API** (see setup instructions above)

4. **Start the development server**
   ```bash
   npx expo start
   ```

5. **Run on your preferred platform**
   - **Web**: Press `w` in the terminal or visit `http://localhost:8081`
   - **iOS Simulator**: Press `i` in the terminal
   - **Android Emulator**: Press `a` in the terminal
   - **Physical Device**: Scan the QR code with Expo Go app

## Project Structure

```
MovieTwitter/
├── src/
│   ├── components/
│   │   ├── MoviePost.tsx      # Individual movie post component
│   │   ├── Header.tsx         # App header with search and profile
│   │   └── BottomNavigation.tsx # Bottom tab navigation
│   ├── screens/
│   │   └── FeedScreen.tsx     # Main feed screen
│   ├── types/
│   │   └── index.ts           # TypeScript type definitions
│   └── utils/
│       └── mockData.ts        # Mock data for demonstration
├── App.tsx                    # Main app component
└── README.md                  # This file
```

## Mock Data

The app currently uses mock data to demonstrate functionality:

### Sample Users
- **Sarah Chen** (@cinemafanatic) - Verified film critic
- **David Rodriguez** (@filmcritic_dave) - Verified movie reviewer
- **Emma Thompson** (@indie_movies) - Indie film enthusiast
- **Mike Johnson** (@blockbuster_lover) - Action movie fan

### Sample Movies
- **Inception** (2010) - Christopher Nolan
- **The Grand Budapest Hotel** (2014) - Wes Anderson
- **Parasite** (2019) - Bong Joon-ho
- **Mad Max: Fury Road** (2015) - George Miller

### Sample Posts
- Movie reviews and discussions
- Spoiler-protected content
- User ratings and opinions
- Hashtag discussions

## Future Enhancements

### Phase 2 Features
- **Movie Database Integration**: Connect to TMDB or OMDB APIs
- **User Authentication**: Sign up/login functionality
- **Real-time Updates**: Live notifications and feed updates
- **Search & Filter**: Find movies, users, and posts
- **User Profiles**: Personal movie collections and stats

### Phase 3 Features
- **Movie Watchlists**: Create and share watchlists
- **Advanced Filtering**: Filter by genre, year, rating, etc.
- **Social Features**: Follow users, create movie clubs
- **Push Notifications**: Stay updated on new releases
- **Offline Support**: Cache posts for offline reading

## Tech Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **UI Components**: Custom components with React Native
- **Icons**: Expo Vector Icons (Ionicons)
- **State Management**: React Hooks
- **Styling**: StyleSheet API

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Movie posters and data are for demonstration purposes
- Icons provided by Ionicons
- Design inspired by modern social media platforms
- [TMDB](https://www.themoviedb.org/) for providing the movie database API
- [Expo](https://expo.dev/) for the React Native development platform
- [React Native](https://reactnative.dev/) for the mobile app framework 