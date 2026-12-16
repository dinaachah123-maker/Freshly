import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    Image,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const COLORS = {
  nightBlue: '#13085E',
  electricOrange: '#FF7A00',
  warmGold: '#FFA800',
  background: '#F4F5F9',
  surface: '#FFFFFF',
  textDark: '#13085E',
  textMuted: '#64748B',
};

export default function WelcomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string }>();
  const displayName =
    typeof params.name === 'string' && params.name.trim().length > 0
      ? params.name.trim()
      : 'Client Freshly';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.badgePill}>
          <Text style={styles.badgeText}>⚡ CONNEXION RÉUSSIE</Text>
        </View>

        <Image
          source={require('../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.welcomeLabel}>Bienvenue,</Text>
        <Text style={styles.userName}>{displayName}</Text>

        <Text style={styles.subtitle}>
          Ravi de vous revoir sur Freshly. Vos produits frais sont prêts à être
          livrés en 15 minutes.
        </Text>

        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.primaryBtn}
          onPress={() =>
            router.replace({
              pathname: '/',
              params: { name: displayName },
            })
          }
        >
          <Text style={styles.primaryBtnText}>Découvrir les produits frais ➔</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.secondaryBtnText}>Changer de compte</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.nightBlue,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 24 : 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgePill: {
    backgroundColor: 'rgba(255, 168, 0, 0.16)',
    borderWidth: 1,
    borderColor: COLORS.warmGold,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  badgeText: {
    color: COLORS.warmGold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 22,
    marginBottom: 18,
  },
  welcomeLabel: {
    color: COLORS.warmGold,
    fontSize: 20,
    fontWeight: '700',
  },
  userName: {
    color: COLORS.surface,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 12,
    marginBottom: 28,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: COLORS.electricOrange,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    marginTop: 16,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    color: COLORS.warmGold,
    fontSize: 13,
    fontWeight: '700',
  },
});