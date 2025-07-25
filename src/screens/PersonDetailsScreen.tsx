import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getPersonDetails } from '../services/tmdbApi';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

interface Person {
  id: string;
  name: string;
  profile: string | null;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  gender: string | null;
  popularity: number;
  knownForDepartments: string[];
  socialLinks: {
    instagram: string | null;
    twitter: string | null;
    facebook: string | null;
    imdb: string | null;
    wikipedia: string | null;
    youtube: string | null;
    tiktok: string | null;
  };
  filmography: Array<{
    id: string;
    title: string;
    poster: string | null;
    year: number | string;
    role: string;
    mediaType: 'movie' | 'tv';
  }>;
  crewCredits: Array<{
    id: string;
    title: string;
    poster: string | null;
    year: number | string;
    role: string;
    mediaType: 'movie' | 'tv';
  }>;
  images: Array<{
    url: string;
    aspectRatio: number;
  }>;
  videos: Array<{
    id: string;
    key: string;
    name: string;
    site: string;
    type: string;
    official: boolean;
  }>;
  careerStats: {
    totalMovies: number;
    totalTVShows: number;
    totalCrewCredits: number;
    totalProjects: number;
  };
  height: string | null;
  spouse: string | null;
  children: string | null;
  education: string | null;
  nationality: string | null;
  languages: string | null;
}

interface PersonDetailsScreenProps {
  route: {
    params: {
      personId: string;
    };
  };
  onBack?: () => void;
  onPressMovie?: (movieId: string) => void;
  onPressTVShow?: (tvShowId: string) => void;
}

const PersonDetailsScreen: React.FC<PersonDetailsScreenProps> = ({ route, onBack, onPressMovie, onPressTVShow }) => {
  const { personId } = route.params;
  const navigation = useNavigation();
  const [person, setPerson] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [biographyExpanded, setBiographyExpanded] = useState(false);

  console.log('PersonDetailsScreen mounted with personId:', personId);

  useEffect(() => {
    console.log('PersonDetailsScreen useEffect triggered with personId:', personId);
    fetchPersonDetails();
  }, [personId]);

  const fetchPersonDetails = async () => {
    try {
      console.log('Fetching person details for ID:', personId);
      setLoading(true);
      setError(null);
      const personData = await getPersonDetails(personId);
      console.log('Person data received:', personData);
      // Map API response to expected UI shape
      setPerson({
        name: personData.name,
        profileImage: personData.profile,
        birthDate: personData.birthday || null,
        deathDate: personData.deathday || null,
        placeOfBirth: personData.placeOfBirth || null,
        biography: personData.biography || '',
        popularity: personData.popularity || null,
        gender: personData.gender || null,
        knownForDepartments: personData.knownForDepartments || [],
        socialLinks: personData.socialLinks || {},
        filmography: personData.filmography || [],
        careerStats: personData.careerStats || {
          totalMovies: 0,
          totalTVShows: 0,
          totalCrewCredits: 0,
          totalProjects: 0,
        },
        images: personData.images || [],
        videos: personData.videos || [],
        height: personData.height || null,
        spouse: personData.spouse || null,
        children: personData.children || null,
        education: personData.education || null,
        nationality: personData.nationality || null,
        languages: personData.languages || null,
      });
    } catch (err) {
      console.error('Error fetching person details:', err);
      setError('Failed to load person details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleBackPress = () => {
    if (onBack) {
      onBack();
    } else {
      navigation.goBack();
    }
  };

  const handleMoviePress = (movieId: string) => {
    if (onPressMovie) {
      onPressMovie(movieId);
    }
  };

  const handleTVShowPress = (tvShowId: string) => {
    if (onPressTVShow) {
      onPressTVShow(tvShowId);
    }
  };

  const handleSocialPress = (platform: string) => {
    const url = person.socialLinks[platform as keyof typeof person.socialLinks];
    if (url) {
      Linking.openURL(url);
    }
  };

  const toggleBiography = () => {
    setBiographyExpanded(!biographyExpanded);
  };

  const getTruncatedBiography = (biography: string, maxLength: number = 350) => {
    if (biography.length <= maxLength) return biography;
    return biography.substring(0, maxLength).trim() + '...';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color="#E5E5E5" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (error || !person) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.errorContent}>
          <Ionicons name="alert-circle-outline" size={64} color="#E5E5E5" />
          <Text style={styles.errorText}>{error || 'Person not found'}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchPersonDetails}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Stats for horizontal row
  const stats = [
    { label: 'KNOWN FOR', value: person.knownForDepartments?.join(', ') || 'N/A' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{person.name}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.heroSection}>
          <View style={styles.posterContainer}>
            {person.profileImage && (
              <Image source={{ uri: person.profileImage }} style={styles.poster} resizeMode="cover" />
            )}
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.personName}>{person.name}</Text>
            <Text style={styles.personDepartment}>{person.knownForDepartments?.map((dep: string) => dep === 'Acting' ? 'Actor' : dep).join(', ')}</Text>
            {/* Social Media Icons Row */}
            <View style={styles.heroSocialRow}>
              {person.socialLinks?.instagram && (
                <TouchableOpacity style={styles.heroSocialButton} onPress={() => handleSocialPress('instagram')}>
                  <Ionicons name="logo-instagram" size={22} color="#fff" />
                </TouchableOpacity>
              )}
              {person.socialLinks?.twitter && (
                <TouchableOpacity style={styles.heroSocialButton} onPress={() => handleSocialPress('twitter')}>
                  <Ionicons name="logo-twitter" size={22} color="#fff" />
                </TouchableOpacity>
              )}
              {person.socialLinks?.facebook && (
                <TouchableOpacity style={styles.heroSocialButton} onPress={() => handleSocialPress('facebook')}>
                  <Ionicons name="logo-facebook" size={22} color="#fff" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
        {/* Personal Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          <View style={styles.actionButtons}>
            {person.birthDate && (
              <TouchableOpacity style={styles.socialButton}>
                <View style={styles.detailButtonContent}>
                  <Text style={styles.socialButtonText}>BORN</Text>
                  <Text style={styles.detailButtonValue}>{formatDate(person.birthDate)}</Text>
                </View>
              </TouchableOpacity>
            )}
            {person.placeOfBirth && (
              <TouchableOpacity style={styles.socialButton}>
                <View style={styles.detailButtonContent}>
                  <Text style={styles.socialButtonText}>Birth Place</Text>
                  <Text style={styles.detailButtonValue}>{
                    person.placeOfBirth
                      ? person.placeOfBirth.replace(/New York City(,? ?)/i, '') || ''
                      : ''
                  }</Text>
                </View>
              </TouchableOpacity>
            )}
            {person.deathDate && (
              <TouchableOpacity style={styles.socialButton}>
                <View style={styles.detailButtonContent}>
                  <Text style={styles.socialButtonText}>Death Date</Text>
                  <Text style={styles.detailButtonValue}>{formatDate(person.deathDate)}</Text>
                </View>
              </TouchableOpacity>
            )}
            {person.gender && (
              <TouchableOpacity style={styles.socialButton}>
                <View style={styles.detailButtonContent}>
                  <Text style={styles.socialButtonText}>Gender</Text>
                  <Text style={styles.detailButtonValue}>{person.gender}</Text>
                </View>
              </TouchableOpacity>
            )}
            {person.knownForDepartments && person.knownForDepartments.length > 0 && (
              <TouchableOpacity style={styles.socialButton}>
                <View style={styles.detailButtonContent}>
                  <Text style={styles.socialButtonText}>Known For</Text>
                  <Text style={styles.detailButtonValue}>{person.knownForDepartments.join(', ')}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {/* Biography Section */}
        {person.biography && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Biography</Text>
            <Text style={styles.biographyText}>
              {biographyExpanded ? person.biography : getTruncatedBiography(person.biography)}
              {!biographyExpanded && person.biography.length > 350 && (
                <Text style={styles.readMoreText} onPress={toggleBiography}>
                  see more
                </Text>
              )}
              {biographyExpanded && person.biography.length > 350 && (
                <Text style={styles.readMoreText} onPress={toggleBiography}>
                  {' '}...see less
                </Text>
              )}
            </Text>
          </View>
        )}

        {/* Career Statistics Section */}
        {person.careerStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Career Statistics</Text>
            <View style={styles.statsBar}>
              <View style={styles.statBlock}>
                <Text style={styles.statNumber}>{person.careerStats.totalMovies}</Text>
                <Text style={styles.statText}>Movies</Text>
              </View>
              <View style={styles.statsDivider} />
              <View style={styles.statBlock}>
                <Text style={styles.statNumber}>{person.careerStats.totalTVShows}</Text>
                <Text style={styles.statText}>TV Shows</Text>
              </View>
              <View style={styles.statsDivider} />
              <View style={styles.statBlock}>
                <Text style={styles.statNumber}>{person.careerStats.totalCrewCredits}</Text>
                <Text style={styles.statText}>Crew Credits</Text>
              </View>
              <View style={styles.statsDivider} />
              <View style={styles.statBlock}>
                <Text style={styles.statNumber}>{person.careerStats.totalProjects}</Text>
                <Text style={styles.statText}>Projects</Text>
              </View>
            </View>
          </View>
        )}

        {/* Videos Section */}
        {person.videos && person.videos.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Videos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.videosScroll}>
              {person.videos.map((video: any) => (
                <TouchableOpacity key={video.id} style={styles.videoCard}>
                  <View style={styles.videoThumbnail}>
                    <Ionicons name="play-circle" size={32} color="#fff" />
                  </View>
                  <Text style={styles.videoTitle} numberOfLines={2}>{video.name}</Text>
                  <Text style={styles.videoType}>{video.type}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Crew Credits Section */}
        {person.crewCredits && person.crewCredits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Crew Credits</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filmographyScroll}>
              {person.crewCredits.map((credit: any) => (
                <TouchableOpacity
                  key={credit.id}
                  style={styles.filmographyCard}
                  onPress={() => credit.mediaType === 'movie' ? handleMoviePress(credit.id) : handleTVShowPress(credit.id)}
                >
                  <Image source={{ uri: credit.poster }} style={styles.filmographyPoster} />
                  <View style={styles.filmographyInfo}>
                    <Text style={styles.filmographyTitle} numberOfLines={2}>{credit.title}</Text>
                    <Text style={styles.filmographyYear}>{credit.year}</Text>
                    <Text style={styles.filmographyRole}>{credit.role}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Enhanced Personal Details Section */}
        {(person.height || person.spouse || person.children || person.education || person.nationality || person.languages) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Details</Text>
            <View style={styles.actionButtons}>
              {person.height && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Height</Text>
                    <Text style={styles.detailButtonValue}>{person.height}</Text>
                  </View>
                </TouchableOpacity>
              )}
              {person.spouse && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Spouse</Text>
                    <Text style={styles.detailButtonValue}>{person.spouse}</Text>
                  </View>
                </TouchableOpacity>
              )}
              {person.children && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Children</Text>
                    <Text style={styles.detailButtonValue}>{person.children}</Text>
                  </View>
                </TouchableOpacity>
              )}
              {person.education && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Education</Text>
                    <Text style={styles.detailButtonValue}>{person.education}</Text>
                  </View>
                </TouchableOpacity>
              )}
              {person.nationality && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Nationality</Text>
                    <Text style={styles.detailButtonValue}>{person.nationality}</Text>
                  </View>
                </TouchableOpacity>
              )}
              {person.languages && (
                <TouchableOpacity style={styles.socialButton}>
                  <View style={styles.detailButtonContent}>
                    <Text style={styles.socialButtonText}>Languages</Text>
                    <Text style={styles.detailButtonValue}>{person.languages}</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Filmography Section */}
        {person.filmography && person.filmography.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Filmography</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filmographyScroll}>
              {[...person.filmography]
                .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
                .map((work: any, index: number) => (
                  <TouchableOpacity
                    key={work.id}
                    style={styles.filmographyPosterBlock}
                    onPress={() => work.mediaType === 'movie' 
                      ? handleMoviePress(work.id) 
                      : handleTVShowPress(work.id)
                    }
                  >
                    <Image source={{ uri: work.poster }} style={styles.filmographyPosterImage} />
                    <Text style={styles.filmographyPosterTitle} numberOfLines={1} ellipsizeMode="tail">{work.title}</Text>
                    {work.role && (
                      <Text style={styles.filmographyPosterRole} numberOfLines={1} ellipsizeMode="tail">{work.role}</Text>
                    )}
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        )}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingText: {
    color: '#E5E5E5',
    fontSize: 16,
    marginTop: 16,
    fontWeight: '400',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContent: {
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#E5E5E5',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    fontWeight: '400',
  },
  retryButton: {
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  retryButtonText: {
    color: '#E5E5E5',
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  heroSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: '#000',
  },
  posterContainer: {
    marginRight: 16,
  },
  poster: {
    width: 120,
    height: 180,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
  },
  personName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  personDepartment: {
    color: '#aaa',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  personTagline: {
    color: '#999',
    fontSize: 12,
    fontWeight: '400',
    marginTop: 4,
    marginBottom: 12,
  },
  heroSocialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  heroSocialButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statLabel: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4,
  },
  statValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 12,
  },
  statDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#333',
    marginHorizontal: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    marginHorizontal: 4,
    paddingVertical: 10,
  },
  actionButtonIcon: {
    marginBottom: 2,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  scrollView: {
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  socialButton: {
    width: '48%',
    height: 70,
    backgroundColor: 'transparent', // Remove background color
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    gap: 4,
  },
  socialButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginTop: 4,
    letterSpacing: 0.5,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  biographyText: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    fontFamily: 'monospace',
  },
  detailsContainer: {
    backgroundColor: '#181818',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 24,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  detailItem: {
    width: '48%',
  },
  detailLabel: {
    color: '#888888',
    fontSize: 14,
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  filmographyScroll: {
    marginLeft: -20,
    paddingLeft: 20,
  },
  filmographyCard: {
    width: 100,
    marginRight: 12,
  },
  filmographyPoster: {
    width: 100,
    height: 140,
    borderRadius: 6,
    marginBottom: 6,
  },
  filmographyInfo: {
    paddingHorizontal: 2,
  },
  filmographyTitle: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'center',
  },
  filmographyYear: {
    color: '#CCCCCC',
    fontSize: 10,
    marginBottom: 1,
    textAlign: 'center',
  },
  filmographyRole: {
    color: '#999999',
    fontSize: 9,
    fontWeight: '400',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  bottomSpacing: {
    height: 40,
  },
  genreSection: {
    marginBottom: 16,
  },
  genreLabel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  actionTagRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionTagButton: {
    flex: 1,
    minWidth: '22%',
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 12,
    paddingHorizontal: 8,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionTagButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginTop: 4,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  technicalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  technicalCard: {
    width: '48%',
    backgroundColor: '#181818',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  technicalLabel: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  technicalValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailButtonContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailButtonValue: {
    color: '#CCCCCC',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '400',
  },
  imagesScroll: {
    marginLeft: -20,
    paddingLeft: 20,
  },
  imageCard: {
    width: 100,
    height: 100,
    marginRight: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  videosScroll: {
    marginLeft: -20,
    paddingLeft: 20,
  },
  videoCard: {
    width: 150,
    marginRight: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 10,
    alignItems: 'center',
  },
  videoThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  videoTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  videoType: {
    color: '#999',
    fontSize: 10,
    fontWeight: '400',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 6, // was 12, now less round
    borderWidth: 1, // add stroke
    borderColor: '#333', // match other containers
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginTop: 10,
  },
  statBlock: {
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statText: {
    color: '#999',
    fontSize: 12,
    fontWeight: '400',
  },
  statsDivider: {
    width: 1,
    height: '60%',
    backgroundColor: '#333',
  },
  filmographyList: {
    flexDirection: 'column',
    gap: 12,
  },
  filmographyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  filmographyRowPoster: {
    width: 70,
    height: 100,
    borderRadius: 6,
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  filmographyRowInfo: {
    flex: 1,
  },
  filmographyRowTitle: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'left',
  },
  filmographyRowYear: {
    color: '#CCCCCC',
    fontSize: 10,
  },
  filmographyRowRole: {
    color: '#CCCCCC',
    fontSize: 13,
    marginBottom: 1,
    textAlign: 'left',
  },
  filmographyDivider: {
    width: '100%',
    height: 1,
    backgroundColor: '#333',
    marginVertical: 0,
  },
  filmographyPosterBlock: {
    width: 100,
    marginRight: 12,
    alignItems: 'flex-start',
  },
  filmographyPosterImage: {
    width: 100,
    height: 140,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  filmographyPosterTitle: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
  },
  filmographyPosterRole: {
    color: '#CCCCCC',
    fontSize: 10,
    marginBottom: 1,
    textAlign: 'left',
  },
  seeMoreButton: {
    marginTop: 10,
    alignSelf: 'center',
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  seeMoreButtonText: {
    color: '#E5E5E5',
    fontSize: 14,
    fontWeight: '500',
  },
  readMoreText: {
    color: '#E5E5E5',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default PersonDetailsScreen; 