import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { discoverMovies } from '../services/tmdbApi';
import { getImageUrl, IMAGE_SIZES } from '../services/tmdbApi';

interface RecommendationModalProps {
  isVisible: boolean;
  onClose: () => void;
}

const RecommendationModal: React.FC<RecommendationModalProps> = ({
  isVisible,
  onClose
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<(string | { label: string; description: string; genres: number[] } | { label: string; providerId: number | null })[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Reset to first question when modal becomes visible
  useEffect(() => {
    if (isVisible) {
      setCurrentQuestion(0);
      setUserAnswers([]);
      setRecommendations([]);
      setShowResults(false);
    }
  }, [isVisible]);

  const questions: Array<{
    title: string;
    options: Array<string | { label: string; description: string; genres: number[] } | { label: string; providerId: number | null }>;
  }> = [
    {
      title: "What type of mood are you in?",
      options: [
        {
          label: 'Laugh',
          description: 'Comedy • Feel-Good • Fun',
          genres: [35, 10751, 16, 10749] // Comedy, Family, Animation, Romance
        },
        {
          label: 'Thrill',
          description: 'Suspense • Horror • Action',
          genres: [53, 27, 28, 80] // Thriller, Horror, Action, Crime
        },
        {
          label: 'Think',
          description: 'Smart • Deep • Mystery',
          genres: [9648, 18, 99, 878] // Mystery, Drama, Documentary, Science Fiction
        },
        {
          label: 'Love',
          description: 'Romance • Emotional • Heartwarming',
          genres: [10749, 18, 10402] // Romance, Drama, Music
        },
        {
          label: 'Feel',
          description: 'Powerful • Inspiring • Epic',
          genres: [12, 14, 36, 10752, 37] // Adventure, Fantasy, History, War, Western
        },
        {
          label: 'Chill',
          description: 'Comfort • Nostalgia • Easy Watch',
          genres: [10751, 10770, 16, 10402] // Family, TV Movie, Animation, Music
        },
        {
          label: 'Adventure',
          description: 'Exploration • Discovery • Journey',
          genres: [12, 14, 36, 10752] // Adventure, Fantasy, History, War
        },
        {
          label: 'Dark',
          description: 'Gritty • Intense • Complex',
          genres: [80, 53, 27, 18] // Crime, Thriller, Horror, Drama
        },
        {
          label: 'Uplifting',
          description: 'Motivational • Inspiring • Positive',
          genres: [10751, 35, 10402, 10770] // Family, Comedy, Music, TV Movie
        }
      ]
    },
    {
      title: "How much time do you have?",
      options: ['Quick (90 min)', 'Standard (2 hours)', 'Epic (2.5+ hours)']
    },
    {
      title: "Choose your streaming platform",
      options: [
        {
          label: 'Netflix',
          providerId: 8
        },
        {
          label: 'Prime Video',
          providerId: 119
        },
        {
          label: 'Hulu',
          providerId: 15
        },
        {
          label: 'Disney+',
          providerId: 220
        },
        {
          label: 'Free',
          providerId: -1 // Special identifier for free movies
        },
        {
          label: "Doesn't matter",
          providerId: null
        }
      ]
    }
  ];

  const handleAnswer = (answer: string | { label: string; description: string; genres: number[] } | { label: string; providerId: number | null }) => {
    const newAnswers = [...userAnswers, answer];
    setUserAnswers(newAnswers);
    
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // All questions answered, fetch recommendations
      fetchRecommendations(newAnswers);
    }
  };

  const fetchRecommendations = async (answers: (string | { label: string; description: string; genres: number[] } | { label: string; providerId: number | null })[]) => {
    setLoading(true);
    try {
      // Map user answers to TMDB filters
      const filters = mapAnswersToFilters(answers);
      
      // Get streaming platform from answers
      let targetProviderId: number | null = null;
      if (answers[2] && typeof answers[2] === 'object' && 'providerId' in answers[2]) {
        const streamingAnswer = answers[2] as { label: string; providerId: number | null };
        targetProviderId = streamingAnswer.providerId;
      }
      
      // Fetch movies with basic filters first
      const result = await discoverMovies({
        ...filters,
        page: 1
      });
      
      if (result.movies && result.movies.length > 0) {
        let filteredMovies = result.movies;
        
        // If user selected a specific streaming platform, verify availability
        if (targetProviderId !== null && targetProviderId !== -1) {
          // Import the function to check individual movie watch providers
          const { getMovieWatchProviders } = await import('../services/tmdbApi');
          
          // Check each movie's actual streaming availability and add watch providers data
          const verifiedMovies = [];
          for (const movie of result.movies) {
            try {
              const watchProviders = await getMovieWatchProviders(movie.id);
              if (watchProviders && watchProviders.flatrate) {
                const isAvailable = watchProviders.flatrate.some(
                  (provider: any) => provider.provider_id === targetProviderId
                );
                if (isAvailable) {
                  // Add watch providers data to the movie
                  movie.watchProviders = watchProviders.flatrate.map((provider: any) => ({
                    provider_name: provider.provider_name,
                    monetization_type: 'flatrate'
                  }));
                  verifiedMovies.push(movie);
                }
              }
            } catch (error) {
              console.log(`Could not verify streaming for movie ${movie.id}`);
            }
            
            // Stop if we have enough verified movies
            if (verifiedMovies.length >= 3) break;
          }
          
          filteredMovies = verifiedMovies;
        } else if (targetProviderId === -1) {
          // For free movies, we need to check if they have free watch providers
          const { getMovieWatchProviders } = await import('../services/tmdbApi');
          
          const verifiedMovies = [];
          for (const movie of result.movies) {
            try {
              const watchProviders = await getMovieWatchProviders(movie.id);
              if (watchProviders && watchProviders.free && watchProviders.free.length > 0) {
                // Add watch providers data to the movie
                movie.watchProviders = watchProviders.free.map((provider: any) => ({
                  provider_name: provider.provider_name,
                  monetization_type: 'free'
                }));
                verifiedMovies.push(movie);
              }
            } catch (error) {
              console.log(`Could not verify free streaming for movie ${movie.id}`);
            }
            
            // Stop if we have enough verified movies
            if (verifiedMovies.length >= 3) break;
          }
          
          filteredMovies = verifiedMovies;
        }
        
        // Take first 3 movies and fetch full details for each
        const moviesToShow = filteredMovies.slice(0, 3);
        
        // Fetch full movie details to get proper genre names and runtime
        const { getMovieDetails } = await import('../services/tmdbApi');
        const detailedMovies = await Promise.all(
          moviesToShow.map(async (movie) => {
            try {
              const fullDetails = await getMovieDetails(movie.id);
              return {
                ...movie,
                genre: fullDetails.genre || movie.genre_ids || [],
                runtime: fullDetails.runtime || movie.runtime
              };
            } catch (error) {
              console.log(`Could not fetch full details for movie ${movie.id}:`, error);
              return movie;
            }
          })
        );
        
        setRecommendations(detailedMovies);
        setShowResults(true);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      // Fallback to popular movies if recommendation fails
      try {
        const fallbackResult = await discoverMovies({
          withVoteAverageGte: 7.0,
          withVoteCountGte: 100,
          sortBy: 'vote_average.desc',
          withReleaseDateLte: '2022-12-31',
          page: 1
        });
        
        if (fallbackResult.movies && fallbackResult.movies.length > 0) {
          setRecommendations(fallbackResult.movies.slice(0, 3));
          setShowResults(true);
        }
      } catch (fallbackError) {
        console.error('Fallback recommendation failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  const mapAnswersToFilters = (answers: (string | { label: string; description: string; genres: number[] } | { label: string; providerId: number | null })[]) => {
    const filters: any = {};
    
    // Map mood to genre (first question) - Use primary genre for better accuracy
    if (answers[0] && typeof answers[0] === 'object' && 'genres' in answers[0]) {
      const moodAnswer = answers[0] as { label: string; description: string; genres: number[] };
      // Use the first genre as primary for more accurate results
      filters.withGenres = moodAnswer.genres[0].toString();
    }
    
    // Map time to runtime (second question) - More precise with 10 min buffer
    if (answers[1]) {
      switch (answers[1]) {
        case 'Quick (90 min)':
          filters.withRuntimeGte = 80;  // 10 min below 90
          filters.withRuntimeLte = 100; // 10 min above 90
          break;
        case 'Standard (2 hours)':
          filters.withRuntimeGte = 110; // 10 min below 120
          filters.withRuntimeLte = 130; // 10 min above 120
          break;
        case 'Epic (2.5+ hours)':
          filters.withRuntimeGte = 140; // 10 min below 150
          filters.withRuntimeLte = 200; // Upper limit for very long movies
          break;
      }
    }
    
    // Map streaming platform (third question) - Ensure availability
    if (answers[2] && typeof answers[2] === 'object' && 'providerId' in answers[2]) {
      const streamingAnswer = answers[2] as { label: string; providerId: number | null };
      if (streamingAnswer.providerId !== null && streamingAnswer.providerId !== -1) {
        filters.withWatchProviders = streamingAnswer.providerId.toString();
        filters.withWatchMonetizationTypes = 'flatrate,free';
        filters.region = 'US';
      } else if (streamingAnswer.providerId === -1) {
        // For free movies, only include free watch providers
        filters.withWatchMonetizationTypes = 'free';
        filters.region = 'US';
      }
    }
    
    // Quality filters to ensure we get the best movies
    filters.withVoteAverageGte = 7.0;
    filters.withVoteCountGte = 100;
    filters.sortBy = 'vote_average.desc'; // Sort by rating instead of popularity for better quality
    
    // Only show movies from 2022 and before (no new movies)
    filters.withReleaseDateLte = '2022-12-31';
    
    return filters;
  };

  const handleShuffle = async () => {
    // Keep the same answers but fetch new recommendations
    setLoading(true);
    try {
      // Map user answers to TMDB filters
      const filters = mapAnswersToFilters(userAnswers);
      
      // Get streaming platform from answers
      let targetProviderId: number | null = null;
      if (userAnswers[2] && typeof userAnswers[2] === 'object' && 'providerId' in userAnswers[2]) {
        const streamingAnswer = userAnswers[2] as { label: string; providerId: number | null };
        targetProviderId = streamingAnswer.providerId;
      }
      
      // Fetch new movies with quality filters
      const result = await discoverMovies({
        ...filters,
        page: Math.floor(Math.random() * 5) + 1 // Random page 1-5 for variety
      });
      
      if (result.movies && result.movies.length > 0) {
        let filteredMovies = result.movies;
        
        // If user selected a specific streaming platform, verify availability
        if (targetProviderId !== null && targetProviderId !== -1) {
          // Import the function to check individual movie watch providers
          const { getMovieWatchProviders } = await import('../services/tmdbApi');
          
          // Check each movie's actual streaming availability and add watch providers data
          const verifiedMovies = [];
          for (const movie of result.movies) {
            try {
              const watchProviders = await getMovieWatchProviders(movie.id);
              if (watchProviders && watchProviders.flatrate) {
                const isAvailable = watchProviders.flatrate.some(
                  (provider: any) => provider.provider_id === targetProviderId
                );
                if (isAvailable) {
                  // Add watch providers data to the movie
                  movie.watchProviders = watchProviders.flatrate.map((provider: any) => ({
                    provider_name: provider.provider_name,
                    monetization_type: 'flatrate'
                  }));
                  verifiedMovies.push(movie);
                }
              }
            } catch (error) {
              console.log(`Could not verify streaming for movie ${movie.id}`);
            }
            
            // Stop if we have enough verified movies
            if (verifiedMovies.length >= 3) break;
          }
          
          filteredMovies = verifiedMovies;
        } else if (targetProviderId === -1) {
          // For free movies, we need to check if they have free watch providers
          const { getMovieWatchProviders } = await import('../services/tmdbApi');
          
          const verifiedMovies = [];
          for (const movie of result.movies) {
            try {
              const watchProviders = await getMovieWatchProviders(movie.id);
              if (watchProviders && watchProviders.free && watchProviders.free.length > 0) {
                // Add watch providers data to the movie
                movie.watchProviders = watchProviders.free.map((provider: any) => ({
                  provider_name: provider.provider_name,
                  monetization_type: 'free'
                }));
                verifiedMovies.push(movie);
              }
            } catch (error) {
              console.log(`Could not verify free streaming for movie ${movie.id}`);
            }
            
            // Stop if we have enough verified movies
            if (verifiedMovies.length >= 3) break;
          }
          
          filteredMovies = verifiedMovies;
        }
        
        // Take first 3 movies and fetch full details for each
        const moviesToShow = filteredMovies.slice(0, 3);
        
        // Fetch full movie details to get proper genre names and runtime
        const { getMovieDetails } = await import('../services/tmdbApi');
        const detailedMovies = await Promise.all(
          moviesToShow.map(async (movie) => {
            try {
              const fullDetails = await getMovieDetails(movie.id);
              return {
                ...movie,
                genre: fullDetails.genre || movie.genre_ids || [],
                runtime: fullDetails.runtime || movie.runtime
              };
            } catch (error) {
              console.log(`Could not fetch full details for movie ${movie.id}:`, error);
              return movie;
            }
          })
        );
        
        setRecommendations(detailedMovies);
      }
    } catch (error) {
      console.error('Error fetching new recommendations:', error);
      // Fallback to popular movies if recommendation fails
      try {
        const fallbackResult = await discoverMovies({
          withVoteAverageGte: 7.0,
          withVoteCountGte: 100,
          sortBy: 'vote_average.desc',
          withReleaseDateLte: '2022-12-31',
          page: Math.floor(Math.random() * 5) + 1
        });
        setRecommendations(fallbackResult.movies.slice(0, 3));
      } catch (fallbackError) {
        console.error('Fallback recommendation failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setCurrentQuestion(0);
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeIcon}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Recommend Me a Movie</Text>
          <Text style={styles.modalSubtitle}>Select these three steps for your film.</Text>
        </View>

        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>{currentQuestion + 1}/3</Text>
        </View>

        <View style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Finding perfect movies for you...</Text>
            </View>
          ) : showResults ? (
            <View style={styles.resultsContainer}>
              <Text style={styles.resultsTitle}>Here are your recommendations:</Text>
              <View style={styles.moviesContainer}>
                {recommendations.map((movie, index) => {
                  console.log('Movie data:', movie); // Debug log
                  return (
                    <TouchableOpacity key={index} style={styles.movieCard}>
                    <Image
                      source={{ uri: movie.poster }}
                      style={styles.moviePoster}
                      resizeMode="cover"
                    />
                    <View style={styles.movieInfo}>
                      <Text style={styles.movieTitle} numberOfLines={2}>
                        {movie.title} ({movie.year})
                      </Text>
                      
                      {/* Director */}
                      {movie.director && (
                        <Text style={styles.movieDirector}>{movie.director}</Text>
                      )}
                      
                      {/* Movie Genre */}
                      {(movie.genre || movie.genre_ids) && (
                        <Text style={styles.movieGenre}>
                          {(() => {
                            let genres: string[] = [];
                            
                            // If we have genre names, use them
                            if (movie.genre && movie.genre.length > 0) {
                              genres = movie.genre.slice(0, 2);
                            }
                            // If we only have genre IDs, convert them to names
                            else if (movie.genre_ids && movie.genre_ids.length > 0) {
                              const genreNames: { [key: number]: string } = {
                                28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
                                80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
                                14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
                                9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
                                10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western'
                              };
                              genres = movie.genre_ids.slice(0, 2).map((genreId: number) => 
                                genreNames[genreId] || 'Unknown'
                              );
                            }
                            
                            return genres.join(' • ');
                          })()}
                        </Text>
                      )}
                      
                      {/* Runtime */}
                      {movie.runtime && (
                        <Text style={styles.movieRuntime}>
                          {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                        </Text>
                      )}
                      
                      {/* Movie Description */}
                      {movie.overview && (
                        <Text style={styles.movieDescription} numberOfLines={2}>
                          {movie.overview}
                        </Text>
                      )}
                      

                      

                    </View>
                  </TouchableOpacity>
                );
                })}
                
                {/* Shuffle button positioned as if it were a fourth movie */}
                <TouchableOpacity style={styles.shuffleButton} onPress={handleShuffle}>
                  <Ionicons name="shuffle" size={20} color="#fff" />
                  <Text style={styles.shuffleText}>Shuffle</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.questionTitle}>{questions[currentQuestion].title}</Text>
              <View style={styles.optionsContainer}>
                {currentQuestion === 0 ? (
                  // First question: 3x2 grid for mood options
                  <View style={styles.moodGridContainer}>
                    {questions[currentQuestion].options.map((option, index) => {
                      if (typeof option === 'object' && 'label' in option) {
                        const moodOption = option as { label: string; description: string; genres: number[] };
                        return (
                          <TouchableOpacity
                            key={index}
                            style={styles.moodOptionButton}
                            onPress={() => handleAnswer(option)}
                          >
                            <Text style={styles.moodOptionLabel}>{moodOption.label}</Text>
                          </TouchableOpacity>
                        );
                      }
                      return null;
                    })}
                  </View>
                ) : (
                  // Other questions: regular vertical list
                  questions[currentQuestion].options.map((option, index) => {
                    if (typeof option === 'string') {
                      return (
                        <TouchableOpacity
                          key={index}
                          style={styles.optionButton}
                          onPress={() => handleAnswer(option)}
                        >
                          <Text style={styles.optionText}>{option}</Text>
                        </TouchableOpacity>
                      );
                    } else if ('providerId' in option) {
                      // Streaming platform options
                      const streamingOption = option as { label: string; providerId: number | null };
                      return (
                        <TouchableOpacity
                          key={index}
                          style={styles.optionButton}
                          onPress={() => handleAnswer(option)}
                        >
                          <Text style={styles.optionText}>{streamingOption.label}</Text>
                        </TouchableOpacity>
                      );
                    }
                    return null;
                  })
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    alignItems: 'center',
  },
  closeIcon: {
    position: 'absolute',
    top: 60,
    right: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#888',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  progressText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  questionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 32,
    fontFamily: 'monospace',
  },
  optionsContainer: {
    gap: 16,
  },
  moodGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  moodOptionButton: {
    width: '31%',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#333',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 55,
  },
  moodOptionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  moodOptionDescription: {
    fontSize: 12,
    color: '#ccc',
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 16,
  },
  optionButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#333',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 16,
    color: '#fff',
    fontFamily: 'monospace',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    marginTop: 16,
    textAlign: 'center',
  },
  resultsContainer: {
    flex: 1,
    paddingHorizontal: 12,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  moviesContainer: {
    flex: 1,
    gap: 16,
  },
  movieCard: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  moviePoster: {
    width: 70,
    height: 105,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  movieInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  movieTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  movieDirector: {
    fontSize: 12,
    color: '#888',
    fontFamily: 'monospace',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  movieYear: {
    fontSize: 14,
    color: '#888',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  movieRating: {
    fontSize: 14,
    color: '#4ECDC4',
    fontFamily: 'monospace',
  },
  movieGenre: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  movieDescription: {
    fontSize: 12,
    color: '#ccc',
    fontFamily: 'monospace',
    lineHeight: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  movieRuntime: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  streamingInfo: {
    marginTop: 8,
  },
  streamingLabel: {
    fontSize: 11,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  streamingServices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  streamingService: {
    fontSize: 10,
    color: '#4ECDC4',
    fontFamily: 'monospace',
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  streamingServiceCard: {
    backgroundColor: 'rgba(44, 44, 46, 0.8)',
    borderRadius: 6,
    padding: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },
  streamingServiceName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F5F5DC',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  streamingServiceType: {
    fontSize: 10,
    color: '#D4AF37',
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  streamingMore: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace',
    fontStyle: 'italic',
  },
  shuffleButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    flexDirection: 'row',
    gap: 8,
  },
  shuffleText: {
    fontSize: 16,
    color: '#fff',
    fontFamily: 'monospace',
  },
});

export default RecommendationModal;
