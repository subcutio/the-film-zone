import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

interface OnboardingNotificationProps {
  isVisible: boolean;
  onClose: () => void;
  watchedCount: number;
}

const { width: screenWidth } = Dimensions.get('window');

const OnboardingNotification: React.FC<OnboardingNotificationProps> = ({
  isVisible,
  onClose,
  watchedCount
}) => {
  const navigation = useNavigation();
  const [currentStep, setCurrentStep] = useState(1);
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(-100))[0];

  const steps = [
    {
      id: 1,
      title: `Congratulations! 🎉`,
      message: `You've logged ${watchedCount} movies during setup. You're ready to discover more!`,
      icon: 'star',
      action: 'Continue'
    },
    {
      id: 2,
      title: 'Track What You Watch',
      message: 'Tap the checkmark icon on any movie to mark it as watched and keep track of your viewing history.',
      icon: 'checkmark-circle',
      action: 'Next'
    },
    {
      id: 3,
      title: 'Save Movies for Later',
      message: 'Tap the bookmark icon to save movies to your library and watch them later.',
      icon: 'bookmark',
      action: 'Got it!'
    }
  ];

  useEffect(() => {
    if (isVisible) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      // Animate out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [isVisible]);

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      handleClose();
    }
  };



  const handleClose = () => {
    onClose();
  };

  const handleActionPress = () => {
    handleNext();
  };

  const currentStepData = steps[currentStep - 1];

  if (!isVisible) return null;

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      {/* Dimmed background overlay */}
      <TouchableOpacity 
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleClose}
      />
      
      <View style={styles.notification}>
        {/* Header with step indicator */}
        <View style={styles.header}>
          <View style={styles.stepIndicator}>
            <Text style={styles.stepText}>{currentStep}/3</Text>
          </View>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={20} color="#888" />
          </TouchableOpacity>
        </View>

                  {/* Content */}
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              {currentStep === 1 ? (
                <Text style={styles.movieCountText}>{watchedCount}</Text>
              ) : (
                <Ionicons name={currentStepData.icon as any} size={32} color="#fff" />
              )}
            </View>
            
            <Text style={styles.title}>{currentStepData.title}</Text>
            <Text style={styles.message}>{currentStepData.message}</Text>
          </View>

        {/* Action button */}
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleActionPress}
          activeOpacity={0.8}
        >
          <Text style={styles.actionButtonText}>{currentStepData.action}</Text>
          <Ionicons 
            name="arrow-forward" 
            size={16} 
            color="#000" 
            style={styles.actionIcon}
          />
        </TouchableOpacity>

        {/* Progress dots */}
        <View style={styles.progressDots}>
          {steps.map((_, index) => (
            <View 
              key={index}
              style={[
                styles.dot,
                index === currentStep - 1 && styles.activeDot
              ]}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 16,
    paddingTop: 60,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  notification: {
    backgroundColor: '#000',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepIndicator: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  stepText: {
    color: '#000',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  message: {
    color: '#ccc',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  actionButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  actionButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginRight: 8,
  },
  actionIcon: {
    marginLeft: 4,
  },
  progressDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#333',
  },
  activeDot: {
    backgroundColor: '#fff',
  },
  movieCountText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
});

export default OnboardingNotification;
