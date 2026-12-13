import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';

/** Ana menü ve galeri ekranlarında ortak kullanılan sade gökyüzü ve bulutlu arka plan bileşeni. */
export function SkyCloudBackground({ children }: { children?: React.ReactNode }) {
  return (
    <ImageBackground
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      source={require('../../assets/background.jpeg')}
      resizeMode="cover"
      style={styles.root}
      imageStyle={styles.image}
    >
      <View style={styles.content}>{children}</View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#8ED6FF',
    overflow: 'hidden',
  },
  image: {
    zIndex: 0,
  },
  content: {
    flex: 1,
    zIndex: 2,
  },
});
