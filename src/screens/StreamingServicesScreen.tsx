import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StreamingService {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface StreamingServicesScreenProps {
  onComplete: (selectedServices: string[]) => void;
  onBack: () => void;
}

const streamingServices: StreamingService[] = [
  { id: 'netflix', name: 'Netflix', icon: '🎬', color: '#E50914' },
  { id: 'disney', name: 'Disney+', icon: '🏰', color: '#0063E5' },
  { id: 'hulu', name: 'Hulu', icon: '🟢', color: '#1CE783' },
  { id: 'amazon', name: 'Prime Video', icon: '📦', color: '#00A8E1' },
  { id: 'hbo', name: 'HBO Max', icon: '📺', color: '#5F2EEA' },
  { id: 'apple', name: 'Apple TV+', icon: '🍎', color: '#000000' },
  { id: 'peacock', name: 'Peacock', icon: '🦚', color: '#00A4E4' },
  { id: 'paramount', name: 'Paramount+', icon: '🔵', color: '#0066CC' },
  { id: 'crunchyroll', name: 'Crunchyroll', icon: '🍊', color: '#F47521' },
  { id: 'funimation', name: 'Funimation', icon: '🎭', color: '#FF6B35' },
  { id: 'youtube', name: 'YouTube', icon: '📺', color: '#FF0000' },
  { id: 'vudu', name: 'Vudu', icon: '💿', color: '#4A90E2' },
];

export default function StreamingServicesScreen({ onComplete, onBack }: StreamingServicesScreenProps) {
  const [selectedServices, setSelectedServices] = useState<Set<string>>(new Set());

  const toggleServiceSelection = (serviceId: string) => {
    const newSelected = new Set(selectedServices);
    if (newSelected.has(serviceId)) {
      newSelected.delete(serviceId);
    } else {
      newSelected.add(serviceId);
    }
    setSelectedServices(newSelected);
  };

  const handleContinue = () => {
    if (selectedServices.size === 0) {
      Alert.alert('Selection Required', 'Please select at least one streaming service to continue.');
      return;
    }

    onComplete(Array.from(selectedServices));
  };

  const renderService = ({ item }: { item: StreamingService }) => {
    const isSelected = selectedServices.has(item.id);

    return (
      <TouchableOpacity
        style={[styles.serviceCard, isSelected && styles.serviceCardSelected]}
        onPress={() => toggleServiceSelection(item.id)}
        activeOpacity={0.8}
      >
        <View style={[styles.serviceIcon, { backgroundColor: item.color }]}>
          <Text style={styles.serviceIconText}>{item.icon}</Text>
        </View>
        <Text style={styles.serviceName}>{item.name}</Text>
        {isSelected && (
          <View style={styles.checkmark}>
            <Ionicons name="checkmark-circle" size={24} color="#fff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>What do you watch on?</Text>
        <Text style={styles.subtitle}>Select your streaming services</Text>
      </View>

      {/* Services Grid */}
      <FlatList
        data={streamingServices}
        renderItem={renderService}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.servicesGrid}
        showsVerticalScrollIndicator={false}
      />

      {/* Continue Button */}
      <View style={styles.footer}>
        <Text style={styles.selectionCount}>
          {selectedServices.size} service{selectedServices.size !== 1 ? 's' : ''} selected
        </Text>
        <TouchableOpacity
          style={[styles.continueButton, selectedServices.size === 0 && styles.continueButtonDisabled]}
          onPress={handleContinue}
          disabled={selectedServices.size === 0}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  backButton: {
    marginBottom: 24,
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
  },
  servicesGrid: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  serviceCard: {
    flex: 1,
    margin: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  serviceCardSelected: {
    borderColor: '#fff',
    backgroundColor: '#333',
  },
  serviceIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  serviceIconText: {
    fontSize: 24,
  },
  serviceName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#000',
    borderRadius: 12,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#000',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  selectionCount: {
    fontSize: 14,
    color: '#ccc',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 16,
  },
  continueButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 18,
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
}); 