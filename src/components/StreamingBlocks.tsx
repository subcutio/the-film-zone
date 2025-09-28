import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StreamingBlock {
  id: string;
  name: string;
  color: string;
  providerId: number; // TMDB watch provider ID
}

interface StreamingBlocksProps {
  onStreamingPress: (streaming: StreamingBlock) => void;
}

const STREAMING_BLOCKS: StreamingBlock[] = [
  { id: 'netflix', name: 'NETFLIX', color: '#000000', providerId: 8 },
  { id: 'prime', name: 'PRIME VIDEO', color: '#000000', providerId: 119 },
  { id: 'hulu', name: 'HULU', color: '#000000', providerId: 15 },
  { id: 'hbo', name: 'HBO MAX', color: '#000000', providerId: 384 },
  { id: 'paramount', name: 'PARAMOUNT+', color: '#000000', providerId: 531 },
  { id: 'disney', name: 'DISNEY+', color: '#000000', providerId: 390 },
];

const StreamingBlocks: React.FC<StreamingBlocksProps> = ({ onStreamingPress }) => {
  const renderStreamingBlock = (streaming: StreamingBlock) => {
    return (
      <TouchableOpacity
        key={streaming.id}
        style={styles.streamingBlock}
        onPress={() => onStreamingPress(streaming)}
        activeOpacity={0.8}
      >
        <View style={styles.streamingContent}>
          <View style={styles.streamingIcon}>
            <Ionicons name="ellipse" size={24} color="#fff" />
          </View>
          <Text style={styles.streamingName}>{streaming.name}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Browse by Streaming</Text>
      <View style={styles.streamingGrid}>
        {STREAMING_BLOCKS.map(renderStreamingBlock)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  streamingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  streamingBlock: {
    width: '48%',
    height: 100,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  streamingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  streamingIcon: {
    marginBottom: 8,
  },
  streamingName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});

export default StreamingBlocks;
