import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

interface TermsScreenProps {
  onBack?: () => void;
}

export const TermsScreen: React.FC<TermsScreenProps> = ({ onBack }) => {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Text style={styles.lastUpdated}>Last updated: January 2024</Text>
          
          <Text style={styles.sectionTitle}>1. ACCEPTANCE OF TERMS</Text>
          <Text style={styles.paragraph}>
            By accessing and using Movie Vault, you accept and agree to be bound by the terms and provision of this agreement.
          </Text>

          <Text style={styles.sectionTitle}>2. DESCRIPTION OF SERVICE</Text>
          <Text style={styles.paragraph}>
            Movie Vault is a personal movie tracking application that allows users to catalog, rate, and track their movie watching habits.
          </Text>

          <Text style={styles.sectionTitle}>3. USER ACCOUNTS</Text>
          <Text style={styles.paragraph}>
            You are responsible for maintaining the confidentiality of your account information and for all activities that occur under your account.
          </Text>

          <Text style={styles.sectionTitle}>4. PRIVACY POLICY</Text>
          <Text style={styles.paragraph}>
            Your privacy is important to us. Please review our Privacy Policy, which also governs your use of the Service, to understand our practices.
          </Text>

          <Text style={styles.sectionTitle}>5. USER CONTENT</Text>
          <Text style={styles.paragraph}>
            You retain ownership of any content you submit to the Service. By submitting content, you grant us a license to use, modify, and display that content.
          </Text>

          <Text style={styles.sectionTitle}>6. PROHIBITED USES</Text>
          <Text style={styles.paragraph}>
            You may not use the Service for any unlawful purpose or to solicit others to perform unlawful acts. You may not violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances.
          </Text>

          <Text style={styles.sectionTitle}>7. INTELLECTUAL PROPERTY</Text>
          <Text style={styles.paragraph}>
            The Service and its original content, features, and functionality are and will remain the exclusive property of Movie Vault and its licensors.
          </Text>

          <Text style={styles.sectionTitle}>8. TERMINATION</Text>
          <Text style={styles.paragraph}>
            We may terminate or suspend your account and bar access to the Service immediately, without prior notice or liability, under our sole discretion, for any reason whatsoever.
          </Text>

          <Text style={styles.sectionTitle}>9. LIMITATION OF LIABILITY</Text>
          <Text style={styles.paragraph}>
            In no event shall Movie Vault, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential, or punitive damages.
          </Text>

          <Text style={styles.sectionTitle}>10. CHANGES TO TERMS</Text>
          <Text style={styles.paragraph}>
            We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, we will provide at least 30 days notice prior to any new terms taking effect.
          </Text>

          <Text style={styles.sectionTitle}>11. CONTACT INFORMATION</Text>
          <Text style={styles.paragraph}>
            If you have any questions about these Terms & Conditions, please contact us at support@movievault.app
          </Text>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By using Movie Vault, you acknowledge that you have read, understood, and agree to be bound by these Terms & Conditions.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  lastUpdated: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 24,
    textAlign: 'center',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 24,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  paragraph: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  footer: {
    marginTop: 32,
    padding: 16,
    backgroundColor: '#111',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  footerText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'monospace',
    lineHeight: 20,
  },
});
