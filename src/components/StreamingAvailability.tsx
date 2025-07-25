import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { getStreamingAvailability, getProviderIcon, StreamingAvailability } from '../services/streamingApi';

interface StreamingAvailabilityProps {
  movieId: string;
  movieTitle?: string;
}

export const StreamingAvailabilityComponent: React.FC<StreamingAvailabilityProps> = ({ 
  movieId, 
  movieTitle 
}) => {
  const [availability, setAvailability] = useState<StreamingAvailability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        setLoading(true);
        const data = await getStreamingAvailability(movieId, movieTitle);
        setAvailability(data);
      } catch (err) {
        setError('Failed to load streaming information');
        console.error('Error fetching streaming availability:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [movieId, movieTitle]);

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>WHERE TO WATCH</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#D4AF37" />
          <Text style={styles.loadingText}>Checking availability...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>WHERE TO WATCH</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (!availability || !availability.providers.length) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>WHERE TO WATCH</Text>
        </View>
        <View style={styles.unavailableContainer}>
          <Text style={styles.unavailableText}>Not currently available for streaming</Text>
          <Text style={styles.unavailableSubtext}>Check back later for updates</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>WHERE TO WATCH</Text>
        <Text style={styles.subtitle}>Available on these platforms</Text>
      </View>
      
      <View style={styles.providersContainer}>
        {availability.providers.map((provider, index) => (
          <TouchableOpacity 
            key={provider.id} 
            style={styles.providerCard}
            activeOpacity={0.8}
          >
            <View style={styles.providerIconContainer}>
              <Text style={styles.providerIcon}>
                {getProviderIcon(provider.name)}
              </Text>
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{provider.name}</Text>
              <Text style={styles.providerType}>
                {provider.type === 'subscription' ? 'Included with subscription' : 
                 provider.type === 'rent' ? `Rent for ${availability.rentPrice || '$3.99'}` :
                 provider.type === 'buy' ? `Buy for ${availability.buyPrice || '$14.99'}` :
                 'Free'}
              </Text>
            </View>
            <View style={styles.watchButton}>
              <Text style={styles.watchButtonText}>WATCH</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {availability.providers.length > 1 && (
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>
            Available on {availability.providers.length} platforms
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(28, 28, 30, 0.95)',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F5F5DC',
    letterSpacing: 1.2,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#D4AF37',
    fontStyle: 'italic',
    letterSpacing: 0.5,
    opacity: 0.8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    color: '#D4AF37',
    marginLeft: 12,
    fontSize: 14,
    fontStyle: 'italic',
  },
  errorContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
  },
  unavailableContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  unavailableText: {
    color: '#8E8E93',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 4,
  },
  unavailableSubtext: {
    color: '#8E8E93',
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
  providersContainer: {
    gap: 12,
  },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(44, 44, 46, 0.8)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },
  providerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  providerIcon: {
    fontSize: 20,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F5F5DC',
    marginBottom: 2,
  },
  providerType: {
    fontSize: 12,
    color: '#D4AF37',
    opacity: 0.8,
  },
  watchButton: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  watchButtonText: {
    color: '#D4AF37',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  summaryContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.2)',
    alignItems: 'center',
  },
  summaryText: {
    color: '#8E8E93',
    fontSize: 12,
    fontStyle: 'italic',
  },
}); 