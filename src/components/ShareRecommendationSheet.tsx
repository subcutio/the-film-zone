import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Share, Alert, Linking } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import { BottomSheetView } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

interface ShareRecommendationSheetProps {
  isVisible: boolean;
  onClose: () => void;
  movieTitle: string;
  recommendationCount?: number;
  onShare?: (platform: string) => void;
}

const snapPoints = ['25%'];

export const ShareRecommendationSheet: React.FC<ShareRecommendationSheetProps> = ({
  isVisible,
  onClose,
  movieTitle,
  recommendationCount = 0,
  onShare,
}) => {
  const bottomSheetRef = React.useRef<BottomSheet>(null);
  const shareMessage = `Just watched "${movieTitle}" and loved it! 🎬✨`;

  React.useEffect(() => {
    if (isVisible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [isVisible]);

  const handleShare = async (platform: string) => {
    if (onShare) onShare(platform);
    try {
      switch (platform) {
        case 'sms':
          await Linking.openURL(`sms:?body=${encodeURIComponent(shareMessage)}`);
          break;
        case 'copy':
          await Clipboard.setStringAsync(shareMessage);
          Alert.alert('Copied!', 'Recommendation copied to clipboard');
          break;
        default:
          await Share.share({ message: shareMessage });
      }
    } catch (e) {
      console.log('Share error:', e);
    }
    onClose();
  };

  const shareOptions = [
    { id: 'sms', label: 'SMS', icon: 'chatbubble', color: '#4ECDC4' },
    { id: 'copy', label: 'Copy', icon: 'copy', color: '#FF6B6B' },
    { id: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#C13584' },
    { id: 'social', label: 'More', icon: 'share-social', color: '#FFD93D' },
  ];

  if (!isVisible) return null;

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={isVisible ? 1 : -1}
      snapPoints={snapPoints}
      onClose={onClose}
      backgroundStyle={styles.bottomSheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
      enablePanDownToClose={true}
    >
      <BottomSheetView style={styles.container}>
        <Text style={styles.title}>Share</Text>
        <View style={styles.optionsRow}>
          {shareOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={styles.iconButton}
              onPress={() => handleShare(option.id)}
            >
              <View style={[styles.iconCircle, { backgroundColor: option.color + '22' }]}> 
                <Ionicons name={option.icon as any} size={28} color="#fff" />
              </View>
              <Text style={styles.optionLabel}>{option.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheetBackground: {
    backgroundColor: '#181818',
  },
  handleIndicator: {
    backgroundColor: '#333',
  },
  container: {
    padding: 16,
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '600',
  },
  rewardText: {
    color: '#4ECDC4',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
    fontWeight: '500',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 4,
  },
  iconButton: {
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  optionLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
}); 