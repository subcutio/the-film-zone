import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

interface LocationSetupScreenProps {
  onComplete: (location: string) => void;
  onBack: () => void;
}

// Common cities/countries for suggestions
const LOCATION_SUGGESTIONS = [
  'New York, NY',
  'Los Angeles, CA',
  'Chicago, IL',
  'Houston, TX',
  'Phoenix, AZ',
  'Philadelphia, PA',
  'San Antonio, TX',
  'San Diego, CA',
  'Dallas, TX',
  'San Jose, CA',
  'Austin, TX',
  'Jacksonville, FL',
  'Fort Worth, TX',
  'Columbus, OH',
  'Charlotte, NC',
  'San Francisco, CA',
  'Indianapolis, IN',
  'Seattle, WA',
  'Denver, CO',
  'Washington, DC',
  'Boston, MA',
  'El Paso, TX',
  'Nashville, TN',
  'Detroit, MI',
  'Oklahoma City, OK',
  'Portland, OR',
  'Las Vegas, NV',
  'Memphis, TN',
  'Louisville, KY',
  'Baltimore, MD',
  'Milwaukee, WI',
  'Albuquerque, NM',
  'Tucson, AZ',
  'Fresno, CA',
  'Sacramento, CA',
  'Mesa, AZ',
  'Kansas City, MO',
  'Atlanta, GA',
  'Long Beach, CA',
  'Colorado Springs, CO',
  'Raleigh, NC',
  'Miami, FL',
  'Virginia Beach, VA',
  'Omaha, NE',
  'Oakland, CA',
  'Minneapolis, MN',
  'Tulsa, OK',
  'Arlington, TX',
  'Tampa, FL',
  'New Orleans, LA',
  'Wichita, KS',
  'Cleveland, OH',
  'Bakersfield, CA',
  'Aurora, CO',
  'Anaheim, CA',
  'Honolulu, HI',
  'Santa Ana, CA',
  'Corpus Christi, TX',
  'Riverside, CA',
  'Lexington, KY',
  'Stockton, CA',
  'Henderson, NV',
  'Saint Paul, MN',
  'St. Louis, MO',
  'Cincinnati, OH',
  'Pittsburgh, PA',
  'Anchorage, AK',
  'Greensboro, NC',
  'Plano, TX',
  'Newark, NJ',
  'Durham, NC',
  'Lincoln, NE',
  'Orlando, FL',
  'Chula Vista, CA',
  'Jersey City, NJ',
  'Chandler, AZ',
  'Madison, WI',
  'Lubbock, TX',
  'Scottsdale, AZ',
  'Reno, NV',
  'Buffalo, NY',
  'Gilbert, AZ',
  'Glendale, AZ',
  'North Las Vegas, NV',
  'Winston-Salem, NC',
  'Chesapeake, VA',
  'Norfolk, VA',
  'Fremont, CA',
  'Garland, TX',
  'Irving, TX',
  'Hialeah, FL',
  'Richmond, VA',
  'Boise, ID',
  'Spokane, WA',
  'Baton Rouge, LA',
];

export default function LocationSetupScreen({ onComplete, onBack }: LocationSetupScreenProps) {
  const [location, setLocation] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'not-requested'>('not-requested');
  const [locationDetected, setLocationDetected] = useState(false);

  const getCurrentLocation = async () => {
    setIsGettingLocation(true);
    
    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setLocationPermission('denied');
        Alert.alert(
          'Location Permission Required',
          'We need access to your location to automatically detect where you are. You can still enter your location manually.',
          [{ text: 'OK' }]
        );
        setIsGettingLocation(false);
        return;
      }

      setLocationPermission('granted');
      
      // Get current location
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // Reverse geocode to get city/state
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (reverseGeocode.length > 0) {
        const place = reverseGeocode[0];
        const city = place.city || place.subregion || '';
        const state = place.region || '';
        const country = place.country || '';
        
        let locationString = '';
        if (city && state) {
          locationString = `${city}, ${state}`;
        } else if (city) {
          locationString = city;
        } else if (state) {
          locationString = state;
        } else if (country) {
          locationString = country;
        }
        
        if (locationString) {
          setLocation(locationString);
          setShowSuggestions(false);
          setLocationDetected(true);
        }
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please enter your location manually.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleLocationChange = (text: string) => {
    setLocation(text);
    
    if (text.length > 0) {
      const filtered = LOCATION_SUGGESTIONS.filter(suggestion =>
        suggestion.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredSuggestions(filtered.slice(0, 10)); // Limit to 10 suggestions
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionPress = (suggestion: string) => {
    setLocation(suggestion);
    setShowSuggestions(false);
  };

  const handleContinue = () => {
    if (!location.trim()) {
      Alert.alert('Error', 'Please enter your location');
      return;
    }

    onComplete(location.trim());
  };

  const renderSuggestion = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={styles.suggestionItem}
      onPress={() => handleSuggestionPress(item)}
    >
      <Ionicons name="location-outline" size={16} color="#666" />
      <Text style={styles.suggestionText}>{item}</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Where are you located?</Text>
          <Text style={styles.subtitle}>This helps us show you relevant content and connect you with users in your area</Text>
        </View>

        {/* GPS Location Button */}
        <View style={styles.gpsSection}>
          {locationDetected ? (
            <View style={styles.locationDetectedContainer}>
              <View style={styles.locationDetectedHeader}>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.locationDetectedText}>Location detected</Text>
              </View>
              <Text style={styles.locationDetectedValue}>{location}</Text>
              <TouchableOpacity 
                style={styles.changeLocationButton}
                onPress={() => {
                  setLocationDetected(false);
                  setLocation('');
                }}
              >
                <Text style={styles.changeLocationText}>Change location</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.gpsButton} 
              onPress={getCurrentLocation}
              disabled={isGettingLocation}
            >
              <Ionicons 
                name="location" 
                size={20} 
                color={isGettingLocation ? "#666" : "#fff"} 
              />
              <Text style={styles.gpsButtonText}>
                {isGettingLocation ? 'Getting your location...' : 'Use my current location'}
              </Text>
              {isGettingLocation && (
                <ActivityIndicator size="small" color="#666" style={styles.gpsLoader} />
              )}
            </TouchableOpacity>
          )}
        </View>

        {!locationDetected && (
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>
        )}

        {/* Location Input - Only show if location not detected via GPS */}
        {!locationDetected && (
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Enter your location</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="location-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your city, state, or country"
                placeholderTextColor="#666"
                value={location}
                onChangeText={handleLocationChange}
                autoCapitalize="words"
                autoCorrect={false}
                onFocus={() => {
                  if (location.length > 0) {
                    setShowSuggestions(true);
                  }
                }}
                onBlur={() => {
                  // Delay hiding suggestions to allow for taps
                  setTimeout(() => setShowSuggestions(false), 200);
                }}
              />
            </View>
            
            {/* Suggestions */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                <FlatList
                  data={filteredSuggestions}
                  renderItem={renderSuggestion}
                  keyExtractor={(item) => item}
                  style={styles.suggestionsList}
                  scrollEnabled={false}
                />
              </View>
            )}
          </View>
        </View>
        )}

        {/* Continue Button at Bottom */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity 
            style={[styles.continueButton, !location.trim() && styles.continueButtonDisabled]} 
            onPress={handleContinue}
            disabled={!location.trim()}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 1,
    padding: 10,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 48,
    marginTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#ccc',
    fontFamily: 'monospace',
    textAlign: 'left',
    lineHeight: 22,
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  inputIcon: {
    marginLeft: 16,
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    paddingVertical: 18,
    paddingRight: 20,
  },
  suggestionsContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginTop: 4,
    maxHeight: 200,
  },
  suggestionsList: {
    paddingVertical: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  suggestionText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
  },
  continueButton: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  continueButtonDisabled: {
    backgroundColor: '#333',
  },
  continueButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  gpsSection: {
    marginBottom: 24,
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#fff',
    gap: 12,
  },
  gpsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    fontWeight: '500',
  },
  gpsLoader: {
    marginLeft: 8,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#000',
  },
  dividerText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    marginHorizontal: 20,
  },
  locationDetectedContainer: {
    backgroundColor: '#000',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#fff',
  },
  locationDetectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  locationDetectedText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  locationDetectedValue: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'monospace',
    fontWeight: '500',
    marginBottom: 16,
  },
  changeLocationButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  changeLocationText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    textDecorationLine: 'underline',
  },
});
