import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Platform,
    SafeAreaView,
    ScrollView,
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
  border: '#E2E8F0',
};

const PROMOS = [
  {
    id: '1',
    code: 'FRESH26',
    title: 'Livraison offerte dès 50 DH',
    description: 'Valable sur toutes vos commandes de produits frais en 15 min.',
    badge: 'ÉCLAIR',
  },
  {
    id: '2',
    code: 'MATIN15',
    title: '-15% sur Boulangerie & Jus',
    description: 'Pains artisanaux chauds et jus d’orange pur sélectionnés chaque matin.',
    badge: 'MATIN',
  },
  {
    id: '3',
    code: 'BIO10',
    title: '10 DH offerts dès 80 DH',
    description: 'Sur votre sélection de fruits frais et produits du jour.',
    badge: 'FRAIS',
  },
];

export default function PromosScreen() {
  const router = useRouter();
  const [selectedCode, setSelectedCode] = useState<string>('FRESH26');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour à l’accueil</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Offres & Codes Promo</Text>
        <Text style={styles.headerSubtitle}>
          Profitez des avantages exclusifs Freshly
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {PROMOS.map((promo) => {
          const isSelected = selectedCode === promo.code;
          return (
            <View
              key={promo.id}
              style={[styles.card, isSelected && styles.cardActive]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.badge}>{promo.badge}</Text>
                <View style={styles.codePill}>
                  <Text style={styles.codeText}>{promo.code}</Text>
                </View>
              </View>

              <Text style={styles.title}>{promo.title}</Text>
              <Text style={styles.description}>{promo.description}</Text>

              <TouchableOpacity
                style={[styles.selectBtn, isSelected && styles.selectBtnActive]}
                onPress={() => setSelectedCode(promo.code)}
              >
                <Text style={styles.selectBtnText}>
                  {isSelected ? '✓ Code sélectionné' : 'Sélectionner ce code'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.nightBlue,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 16 : 12,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  backText: {
    color: COLORS.warmGold,
    fontSize: 13,
    fontWeight: '700',
  },
  headerTitle: {
    color: COLORS.surface,
    fontSize: 22,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: COLORS.warmGold,
    fontSize: 12,
    marginTop: 4,
  },
  list: {
    padding: 16,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardActive: {
    borderColor: COLORS.electricOrange,
    borderWidth: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    backgroundColor: COLORS.warmGold,
    color: COLORS.nightBlue,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  codePill: {
    backgroundColor: COLORS.nightBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  codeText: {
    color: COLORS.warmGold,
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    color: COLORS.textDark,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  selectBtn: {
    marginTop: 14,
    backgroundColor: COLORS.nightBlue,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  selectBtnActive: {
    backgroundColor: COLORS.electricOrange,
  },
  selectBtnText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '800',
  },
});