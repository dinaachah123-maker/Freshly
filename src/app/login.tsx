import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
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
  border: '#E2E8F0',
};

function formatNameFromEmail(emailValue: string): string {
  const prefix = emailValue.split('@')[0] || '';
  const cleaned = prefix.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'Client Freshly';
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export default function LoginScreen() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  const handleSubmit = () => {
    if (!email.trim() || !password.trim()) {
      setMessage('Veuillez renseigner votre e-mail et votre mot de passe.');
      return;
    }

    const resolvedName =
      fullName.trim().length > 0
        ? fullName.trim()
        : formatNameFromEmail(email.trim());

    setMessage('');
    router.push({
      pathname: '/welcome',
      params: { name: resolvedName },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>

        <View style={styles.logoCard}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brandTitle}>FRESHLY</Text>
          <Text style={styles.subtitle}>
            {isRegister
              ? 'Créez votre compte pour vos courses éclair'
              : 'Connectez-vous pour suivre vos livraisons en 15 min'}
          </Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {isRegister ? 'Nom complet' : 'Votre nom (optionnel)'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Ex. Dina Achahboun"
              placeholderTextColor={COLORS.textMuted}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Adresse e-mail</Text>
            <TextInput
              style={styles.input}
              placeholder="exemple@email.com"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {message.length > 0 && (
            <Text style={styles.statusMsg}>{message}</Text>
          )}

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit}>
            <Text style={styles.primaryBtnText}>
              {isRegister ? 'Créer mon compte' : 'Se connecter'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchBtn}
            onPress={() => {
              setIsRegister(!isRegister);
              setMessage('');
            }}
          >
            <Text style={styles.switchText}>
              {isRegister
                ? 'Déjà un compte ? Se connecter'
                : 'Nouveau sur Freshly ? Créer un compte'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.nightBlue,
  },
  inner: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 20 : 14,
    left: 20,
    zIndex: 10,
  },
  backText: {
    color: COLORS.warmGold,
    fontSize: 14,
    fontWeight: '700',
  },
  logoCard: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 20,
    marginBottom: 10,
  },
  brandTitle: {
    color: COLORS.surface,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 1,
  },
  subtitle: {
    color: COLORS.warmGold,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 10,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    color: COLORS.textDark,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: COLORS.textDark,
  },
  statusMsg: {
    color: COLORS.electricOrange,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: COLORS.electricOrange,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  switchBtn: {
    marginTop: 14,
    alignItems: 'center',
  },
  switchText: {
    color: COLORS.nightBlue,
    fontSize: 13,
    fontWeight: '700',
  },
});