import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

interface BirthdateSetupScreenProps {
  onComplete: (birthdate: string) => void;
  onBack: () => void;
}

export default function BirthdateSetupScreen({ onComplete, onBack }: BirthdateSetupScreenProps) {
  const [birthdate, setBirthdate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    // Handle Android date picker dismissal
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    // Only update birthdate if a date was actually selected
    if (selectedDate && event.type !== 'dismissed') {
      setBirthdate(selectedDate);
    }
  };

  const showDatePickerModal = () => {
    setShowDatePicker(true);
  };

  const handleConfirmDate = () => {
    setShowDatePicker(false);
  };

  const handleCancelDate = () => {
    setShowDatePicker(false);
  };

  // Improved age calculation function
  const calculateAge = (birthDate: Date): number => {
    const today = new Date();
    
    // Create dates for comparison (ignore time)
    const birth = new Date(birthDate.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    let age = current.getFullYear() - birth.getFullYear();
    
    // Check if birthday has occurred this year
    const hasHadBirthdayThisYear = 
      current.getMonth() > birth.getMonth() || 
      (current.getMonth() === birth.getMonth() && current.getDate() >= birth.getDate());
    
    if (!hasHadBirthdayThisYear) {
      age--;
    }
    
    return age;
  };

  const handleContinue = () => {
    if (!birthdate) {
      Alert.alert('Error', 'Please select your birthdate');
      return;
    }

    try {
      // Use improved age calculation
      const age = calculateAge(birthdate);
      
      console.log('BirthdateSetupScreen Debug - Selected date:', birthdate);
      console.log('BirthdateSetupScreen Debug - Calculated age:', age);

      if (age < 13) {
        Alert.alert(
          'Age Requirement', 
          'You must be at least 13 years old to use this app. Please select a different birthdate.'
        );
        return;
      }

      if (age > 120) {
        Alert.alert(
          'Invalid Date', 
          'Please select a valid birthdate.'
        );
        return;
      }

      // Format date as ISO string for storage
      const birthdateString = birthdate.toISOString();
      console.log('BirthdateSetupScreen Debug - Saving birthdate:', birthdateString);
      onComplete(birthdateString);
      
    } catch (error) {
      console.error('BirthdateSetupScreen Error - Date processing error:', error);
      Alert.alert('Error', 'There was an issue processing your birthdate. Please try again.');
    }
  };

  const formatDate = (date: Date) => {
    try {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.error('BirthdateSetupScreen Error - Date formatting error:', error);
      return 'Invalid Date';
    }
  };

  // Get a reasonable default date (18 years ago)
  const getDefaultDate = (): Date => {
    const defaultDate = new Date();
    defaultDate.setFullYear(defaultDate.getFullYear() - 18);
    return defaultDate;
  };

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
          <Text style={styles.title}>When's your birthday?</Text>
          <Text style={styles.subtitle}>We use this to personalize your experience and ensure you're old enough to use the app</Text>
        </View>

        {/* Date Selection */}
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Birthdate</Text>
            <TouchableOpacity 
              style={styles.datePickerButton} 
              onPress={showDatePickerModal}
            >
              <Text style={styles.datePickerText}>
                {birthdate ? formatDate(birthdate) : 'Select your birthdate'}
              </Text>
              <Ionicons name="calendar-outline" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Continue Button at Bottom */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity 
            style={[styles.continueButton, !birthdate && styles.continueButtonDisabled]} 
            onPress={handleContinue}
            disabled={!birthdate}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showDatePicker}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={handleCancelDate}>
                  <Text style={styles.modalButton}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Select Birthdate</Text>
                <TouchableOpacity onPress={handleConfirmDate}>
                  <Text style={styles.modalButton}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={birthdate || getDefaultDate()}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                maximumDate={new Date()} // Can't select future dates
                minimumDate={new Date(1900, 0, 1)} // Reasonable minimum date
                style={styles.datePicker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        showDatePicker && (
          <DateTimePicker
            value={birthdate || getDefaultDate()}
            mode="date"
            display="default"
            onChange={handleDateChange}
            maximumDate={new Date()} // Can't select future dates
            minimumDate={new Date(1900, 0, 1)} // Reasonable minimum date
          />
        )
      )}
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
  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: '#333',
  },
  datePickerText: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  modalButton: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  datePicker: {
    backgroundColor: '#1a1a1a',
  },
});
