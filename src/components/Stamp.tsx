import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

export const Stamp: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <View style={styles.container}>
    <Image
      source={require('../../assets/stamp-container-s.png')}
      style={{ width: size, height: size, resizeMode: 'contain' }}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
}); 