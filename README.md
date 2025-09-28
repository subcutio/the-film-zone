# The Film Zone 🎬

A comprehensive React Native movie discovery and social platform built with Expo. Discover movies, share reviews, track your watchlist, and connect with fellow movie enthusiasts.

## 🌟 Features

### 🎥 Movie Discovery
- **Advanced Search**: Search movies by title, genre, year, cast, and more
- **Personalized Recommendations**: AI-powered movie suggestions based on your preferences
- **Genre Exploration**: Browse movies by genre with beautiful category blocks
- **Streaming Integration**: See where movies are available to stream
- **Movie Details**: Comprehensive movie information including cast, crew, ratings, and trailers

### 👤 User Experience
- **User Authentication**: Secure login/signup with Firebase
- **Profile Management**: Customizable user profiles with watchlists and preferences
- **Social Features**: Like, comment, and share movie recommendations
- **Leaderboards**: Compete with friends on movie discovery and ratings
- **Birthdate Setup**: Age-appropriate content filtering

### 🔍 Discovery System
- **For You Feed**: Personalized movie recommendations
- **Trending Movies**: Currently popular films
- **Genre Pages**: Dedicated pages for each movie genre
- **Streaming Pages**: Movies available on specific platforms
- **Advanced Filters**: Filter by rating, year, runtime, and more

### 📱 Modern UI/UX
- **Dark Theme**: Sleek, modern dark interface
- **Responsive Design**: Optimized for both iOS and Android
- **Smooth Animations**: Fluid transitions and interactions
- **Bottom Navigation**: Intuitive tab-based navigation
- **Bottom Sheets**: Modern modal interactions

## 🚀 Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (version 18 or higher) - [Download here](https://nodejs.org/)
- **npm** or **yarn** package manager
- **Expo CLI** - Install globally: `npm install -g @expo/cli`
- **Git** - [Download here](https://git-scm.com/)

#### For iOS Development:
- **Xcode** (macOS only) - [Download from App Store](https://apps.apple.com/us/app/xcode/id497799835)
- **iOS Simulator** (comes with Xcode)

#### For Android Development:
- **Android Studio** - [Download here](https://developer.android.com/studio)
- **Android SDK** and **Android Emulator**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/the-film-zone.git
   cd the-film-zone
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the root directory:
   ```bash
   # TMDB API Configuration
   TMDB_API_KEY=your_tmdb_api_key_here
   TMDB_ACCESS_TOKEN=your_tmdb_access_token_here
   
   # Firebase Configuration
   FIREBASE_API_KEY=your_firebase_api_key
   FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   FIREBASE_PROJECT_ID=your_project_id
   FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   FIREBASE_APP_ID=your_app_id
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on your preferred platform**
   - **Web**: Press `w` in the terminal or visit `http://localhost:8081`
   - **iOS Simulator**: Press `i` in the terminal (requires Xcode)
   - **Android Emulator**: Press `a` in the terminal (requires Android Studio)
   - **Physical Device**: Scan the QR code with the Expo Go app

## 🔧 Configuration

### TMDB API Setup

The app uses The Movie Database (TMDB) API for movie data:

1. **Get TMDB API Key**:
   - Go to [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)
   - Create an account and request an API key
   - You'll receive both a `v3` API key and a `v4` access token

2. **Configure API Key**:
   - Open `src/config/env.ts`
   - Replace the placeholder values with your actual API keys
   - Set `ENABLE_REAL_API: true` to use real TMDB data

### Firebase Setup

For user authentication and data storage:

1. **Create Firebase Project**:
   - Go to [https://console.firebase.google.com/](https://console.firebase.google.com/)
   - Create a new project
   - Enable Authentication and Firestore Database

2. **Get Firebase Configuration**:
   - Go to Project Settings > General
   - Scroll down to "Your apps" and add a web app
   - Copy the configuration object

3. **Configure Firebase**:
   - Update `src/config/firebase.ts` with your Firebase configuration
   - Set up authentication providers in Firebase Console

### Streaming API Setup

For streaming availability data:

1. **Get Streaming API Key**:
   - Sign up at [JustWatch API](https://www.justwatch.com/api) or similar service
   - Get your API key

2. **Configure Streaming Service**:
   - Update `src/services/streamingApi.ts` with your API key
   - Configure the streaming providers you want to support

## 📁 Project Structure

```
the-film-zone/
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── AdvancedSearchFilters.tsx
│   │   ├── BottomNavigation.tsx
│   │   ├── DiscoverCategories.tsx
│   │   ├── GenreBlocks.tsx
│   │   ├── Header.tsx
│   │   ├── MoviePost.tsx
│   │   ├── OnboardingNotification.tsx
│   │   ├── ProfilePictureEditor.tsx
│   │   ├── RecommendationModal.tsx
│   │   ├── ShareOptionsBottomSheet.tsx
│   │   ├── SimpleForYou.tsx
│   │   ├── StreamingBlocks.tsx
│   │   └── TrailerModal.tsx
│   ├── config/              # Configuration files
│   │   ├── discoverCategories.ts
│   │   ├── env.ts
│   │   ├── firebase.ts
│   │   └── userProfile.ts
│   ├── context/             # React Context providers
│   │   ├── AuthContext.tsx
│   │   ├── LibraryContext.tsx
│   │   ├── ProfileContext.tsx
│   │   ├── UserProfileContext.tsx
│   │   └── UsersContext.tsx
│   ├── hooks/               # Custom React hooks
│   │   ├── useAnalytics.ts
│   │   ├── useApi.ts
│   │   └── useSimpleRecommendations.ts
│   ├── screens/             # App screens
│   │   ├── AuthScreen.tsx
│   │   ├── BirthdateSetupScreen.tsx
│   │   ├── FeedScreen.tsx
│   │   ├── GenrePage.tsx
│   │   ├── LeaderboardScreen.tsx
│   │   ├── LibraryScreen.tsx
│   │   ├── MovieDetailsScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   ├── ReviewsScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   ├── StreamingPage.tsx
│   │   └── WatchStatsScreen.tsx
│   ├── services/            # API and business logic
│   │   ├── analyticsService.ts
│   │   ├── commentService.ts
│   │   ├── databaseService.ts
│   │   ├── simpleRecommendationService.ts
│   │   ├── streamingApi.ts
│   │   └── tmdbApi.ts
│   ├── types/               # TypeScript type definitions
│   │   └── index.ts
│   └── utils/               # Utility functions
│       ├── movieUtils.ts
│       ├── runtimeUtils.ts
│       └── userUtils.ts
├── assets/                  # Static assets
├── App.tsx                  # Main app component
├── app.json                 # Expo configuration
├── eas.json                 # EAS Build configuration
└── package.json             # Dependencies and scripts
```

## 🛠️ Available Scripts

- `npm start` - Start the Expo development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS device/simulator
- `npm run web` - Run on web browser
- `npm run build:android` - Build Android APK
- `npm run build:ios` - Build iOS app

## 📱 Platform Support

- **iOS**: 13.0+
- **Android**: API level 21+ (Android 5.0)
- **Web**: Modern browsers with ES6+ support

## 🔒 Security & Privacy

- User authentication handled securely through Firebase
- API keys stored in environment variables
- Age-appropriate content filtering
- Privacy-compliant data handling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [The Movie Database (TMDB)](https://www.themoviedb.org/) for providing comprehensive movie data
- [Expo](https://expo.dev/) for the React Native development platform
- [Firebase](https://firebase.google.com/) for authentication and database services
- [React Native](https://reactnative.dev/) for the mobile app framework 
- [JustWatch](https://www.justwatch.com/) for streaming availability data

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/yourusername/the-film-zone/issues) page
2. Create a new issue with detailed information
3. Contact the development team

## 🗺️ Roadmap

### Upcoming Features
- [ ] Push notifications for new releases
- [ ] Offline movie caching
- [ ] Social movie clubs and groups
- [ ] Advanced recommendation algorithms
- [ ] Movie trailer integration
- [ ] Watch party features
- [ ] Integration with more streaming services

---

**Happy movie discovering! 🍿**