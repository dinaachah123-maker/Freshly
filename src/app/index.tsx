import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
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

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const GEMINI_MODEL = 'gemini-3.8-flash';

const CATEGORIES = ['Tout', 'Fruits', 'Laiterie', 'Boulangerie', 'Boissons'];

const PRODUCTS = [
  {
    id: '1',
    name: 'Pommes Rouges Bio',
    price: 15.0,
    category: 'Fruits',
    badge: 'Bio',
    unit: '1 kg',
    image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=300',
  },
  {
    id: '2',
    name: 'Bananes Douces',
    price: 12.0,
    category: 'Fruits',
    badge: 'Frais',
    unit: '1 kg',
    image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=300',
  },
  {
    id: '3',
    name: 'Lait Frais Entier',
    price: 9.5,
    category: 'Laiterie',
    badge: 'Éclair',
    unit: '1 L',
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=300',
  },
  {
    id: '4',
    name: 'Pain Artisanal',
    price: 5.0,
    category: 'Boulangerie',
    badge: 'Chaud',
    unit: 'Pièce',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300',
  },
  {
    id: '5',
    name: 'Jus d’Orange Pur',
    price: 18.0,
    category: 'Boissons',
    badge: '-15%',
    unit: '1 L',
    image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=300',
  },
  {
    id: '6',
    name: 'Fraises du Jour',
    price: 22.0,
    category: 'Fruits',
    badge: 'Top',
    unit: '500 g',
    image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=300',
  },
];

type ChatMessage = {
  id: string;
  sender: 'bot' | 'user';
  text: string;
};

const QUICK_QUESTIONS = [
  'Idée petit-déjeuner frais',
  'Livraison & frais en DH',
  'Meilleurs codes promo',
  'Conseil selon mon panier',
];

function buildFreshlySystemPrompt(
  userName: string | null,
  cartItemsSummary: string
): string {
  const catalogText = PRODUCTS.map(
    (p) => `- ${p.name} (${p.category}, ${p.unit}) : ${p.price.toFixed(2)} DH`
  ).join('\n');

  return [
    'Tu es l’assistant IA officiel de Freshly, une application de courses fraîches livrées en 15 minutes.',
    userName
      ? `Le client connecté s’appelle ${userName}. Adresse-lui des réponses chaleureuses et concises.`
      : 'Réponds de façon chaleureuse, claire et concise en français.',
    'Règles de livraison et promos Freshly :',
    '- Livraison éclair : ~15 minutes.',
    '- Frais de livraison : offerts dès 50 DH de commande, sinon 10 DH.',
    '- Codes promo : FRESH26 (livraison offerte dès 50 DH), MATIN15 (-15% sur boulangerie & jus), BIO10 (10 DH offerts dès 80 DH).',
    'Catalogue disponible :',
    catalogText,
    `Panier actuel du client : ${cartItemsSummary}.`,
    'Recommande uniquement des produits présents dans le catalogue quand tu suggères des articles, et reste bref et utile.',
  ].join('\n');
}

function localFallbackReply(userText: string, userName: string | null): string {
  const q = userText.toLowerCase();
  const prefix = userName ? `${userName}, ` : '';

  if (
    q.includes('déjeuner') ||
    q.includes('matin') ||
    q.includes('idée') ||
    q.includes('recette')
  ) {
    return `${prefix}pour un petit-déjeuner frais, associez notre Pain Artisanal (5.00 DH), le Jus d’Orange Pur (18.00 DH) et des Fraises du Jour (22.00 DH) — total 45.00 DH (ou ajoutez un Lait Frais Entier à 9.50 DH pour passer les 50 DH et bénéficier de la livraison offerte).`;
  }
  if (q.includes('livr') || q.includes('15') || q.includes('50') || q.includes('frais')) {
    return `${prefix}la livraison Freshly prend environ 15 min. Elle est offerte dès 50 DH d’achat (sinon 10 DH).`;
  }
  if (q.includes('promo') || q.includes('code') || q.includes('fresh26')) {
    return `${prefix}codes actifs : FRESH26 (livraison offerte dès 50 DH), MATIN15 (-15% boulangerie & jus) et BIO10 (-10 DH dès 80 DH).`;
  }
  return `${prefix}je suis l’assistant IA Freshly. Ajoutez une clé API Gemini dans EXPO_PUBLIC_GEMINI_API_KEY pour activer les réponses IA génératives complètes ; en attendant, je peux vous guider sur les produits, la livraison en 15 min et les codes promo.`;
}

async function askGeminiAI(
  history: ChatMessage[],
  userName: string | null,
  cartItemsSummary: string
): Promise<string> {
  const lastUserMsg = history[history.length - 1]?.text || '';
  if (!GEMINI_API_KEY.trim()) {
    return localFallbackReply(lastUserMsg, userName);
  }

  const contents = history.slice(-10).map((msg) => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    GEMINI_API_KEY.trim()
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          { text: buildFreshlySystemPrompt(userName, cartItemsSummary) },
        ],
      },
      contents,
    }),
  });

  if (!response.ok) {
    return localFallbackReply(lastUserMsg, userName);
  }

  const data = await response.json();
  const aiText =
    data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('')
      .trim() || '';

  return aiText || localFallbackReply(lastUserMsg, userName);
}

export default function FreshlyHomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string }>();
  const connectedUser =
    typeof params.name === 'string' && params.name.trim().length > 0
      ? params.name.trim()
      : null;

  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('Tout');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartModalVisible, setCartModalVisible] = useState<boolean>(false);

  const [chatModalVisible, setChatModalVisible] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'bot',
      text: connectedUser
        ? `Bonjour ${connectedUser} ! Je suis l’assistant IA Freshly. Demandez-moi des idées repas, des conseils produits ou des infos livraison.`
        : 'Bonjour ! Je suis l’assistant IA Freshly. Posez-moi n’importe quelle question sur nos produits frais, vos courses ou nos offres.',
    },
  ]);

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Tout' || item.category === selectedCategory;
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const addToCart = (id: string) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => {
      const updated = { ...prev };
      if (updated[id] > 1) {
        updated[id] -= 1;
      } else {
        delete updated[id];
      }
      return updated;
    });
  };

  const getTotalItems = () => Object.values(cart).reduce((a, b) => a + b, 0);

  const getSubtotal = () => {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const item = PRODUCTS.find((p) => p.id === id);
      return sum + (item ? item.price * qty : 0);
    }, 0);
  };

  const deliveryFee = getSubtotal() >= 50 || getSubtotal() === 0 ? 0 : 10;
  const grandTotal = (getSubtotal() + deliveryFee).toFixed(2);

  const cartSummaryText = useMemo(() => {
    const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
    if (entries.length === 0) return 'panier vide';
    return entries
      .map(([id, qty]) => {
        const p = PRODUCTS.find((item) => item.id === id);
        return p ? `${qty}x ${p.name}` : null;
      })
      .filter(Boolean)
      .join(', ');
  }, [cart]);

  const handleCheckout = () => {
    const totalItems = getTotalItems();
    const orderId = `FR-${Math.floor(1000 + Math.random() * 9000)}`;
    setCart({});
    setCartModalVisible(false);

    router.push({
      pathname: '/order-tracking',
      params: {
        orderId,
        total: grandTotal,
        itemsCount: String(totalItems),
        ...(connectedUser ? { name: connectedUser } : {}),
      },
    });
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isAiThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setIsAiThinking(true);

    try {
      const replyText = await askGeminiAI(
        nextHistory,
        connectedUser,
        cartSummaryText
      );
      const botMsg: ChatMessage = {
        id: `b-${Date.now() + 1}`,
        sender: 'bot',
        text: replyText,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: localFallbackReply(trimmed, connectedUser),
        },
      ]);
    } finally {
      setIsAiThinking(false);
    }
  };

  const hasCart = getTotalItems() > 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandRow}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <View style={styles.brandTextCol}>
              <Text style={styles.brandTitle}>FRESHLY</Text>
              <Text style={styles.slogan} numberOfLines={1}>
                {connectedUser
                  ? `Bonjour ${connectedUser} • Livraison éclair`
                  : 'Vos courses en un clic, livrées en un éclair.'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.promosNavBtn}
              onPress={() => router.push('/promos')}
            >
              <Text style={styles.promosNavText}>Offres</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.loginNavBtn}
              onPress={() => router.push('/login')}
            >
              <Text style={styles.loginNavText} numberOfLines={1}>
                {connectedUser ? connectedUser : 'Compte'}
              </Text>
            </TouchableOpacity>
            <View style={styles.speedBadge}>
              <Text style={styles.speedBadgeText}>⚡ 15 min</Text>
            </View>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un produit frais..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={0.88}
        style={styles.promoBanner}
        onPress={() => router.push('/promos')}
      >
        <View style={styles.promoTextCol}>
          <Text style={styles.promoTag}>OFFRE ÉCLAIR</Text>
          <Text style={styles.promoTitle}>Livraison offerte dès 50 DH !</Text>
          <Text style={styles.promoSubtitle}>
            Touchez pour voir tous les codes promo
          </Text>
        </View>
        <View style={styles.promoPill}>
          <Text style={styles.promoPillText}>FRESH26</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.categoriesWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    active && styles.categoryChipTextActive,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.gridContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              Aucun produit trouvé pour « {searchQuery} ».
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const quantity = cart[item.id] || 0;
          return (
            <View style={styles.productCard}>
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: item.image }}
                  style={styles.productImage}
                />
                <View style={styles.productBadge}>
                  <Text style={styles.productBadgeText}>{item.badge}</Text>
                </View>
              </View>

              <Text style={styles.productCategory}>
                {item.category} • {item.unit}
              </Text>
              <Text style={styles.productName} numberOfLines={1}>
                {item.name}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={styles.productPrice}>
                  {item.price.toFixed(2)} DH
                </Text>

                {quantity > 0 ? (
                  <View style={styles.counterRow}>
                    <TouchableOpacity
                      onPress={() => removeFromCart(item.id)}
                      style={styles.counterBtn}
                    >
                      <Text style={styles.counterBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{quantity}</Text>
                    <TouchableOpacity
                      onPress={() => addToCart(item.id)}
                      style={styles.counterBtn}
                    >
                      <Text style={styles.counterBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => addToCart(item.id)}
                    style={styles.plusBtn}
                  >
                    <Text style={styles.plusBtnText}>+</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      <TouchableOpacity
        activeOpacity={0.9}
        style={[styles.chatFab, hasCart && styles.chatFabAboveCart]}
        onPress={() => setChatModalVisible(true)}
      >
        <View style={styles.chatIconFrame}>
          <Image
            source={require('../../assets/images/ai-bot.png')}
            style={styles.chatFabIcon}
            resizeMode="cover"
          />
        </View>
        <Text style={styles.chatFabText}>IA Aide</Text>
      </TouchableOpacity>

      {hasCart && (
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.cartBar}
          onPress={() => setCartModalVisible(true)}
        >
          <View>
            <Text style={styles.cartBarCount}>
              {getTotalItems()} article(s) •{' '}
              {deliveryFee === 0 ? 'Livraison offerte' : `+${deliveryFee} DH`}
            </Text>
            <Text style={styles.cartBarTotal}>Total : {grandTotal} DH</Text>
          </View>
          <View style={styles.checkoutBtn}>
            <Text style={styles.checkoutText}>Voir le panier ➔</Text>
          </View>
        </TouchableOpacity>
      )}

      <Modal
        visible={chatModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setChatModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.chatOverlay}
        >
          <View style={styles.chatCard}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderBrand}>
                <Image
                  source={require('../../assets/images/ai-bot.png')}
                  style={styles.chatHeaderAvatar}
                  resizeMode="cover"
                />
                <View>
                  <Text style={styles.chatTitle}>Assistant IA Freshly</Text>
                  <Text style={styles.chatSubtitle}>
                    {GEMINI_API_KEY.trim()
                      ? 'Propulsé par Gemini IA'
                      : 'Mode local actif • Clé IA dans .env'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setChatModalVisible(false)}>
                <Text style={styles.chatClose}>Fermer ✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickRow}
            >
              {QUICK_QUESTIONS.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={styles.quickChip}
                  onPress={() => sendMessage(q)}
                >
                  <Text style={styles.quickChipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView contentContainerStyle={styles.messagesList}>
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.bubble,
                    m.sender === 'user' ? styles.userBubble : styles.botBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      m.sender === 'user'
                        ? styles.userBubbleText
                        : styles.botBubbleText,
                    ]}
                  >
                    {m.text}
                  </Text>
                </View>
              ))}

              {isAiThinking && (
                <View style={[styles.bubble, styles.botBubble, styles.thinkingRow]}>
                  <ActivityIndicator size="small" color={COLORS.electricOrange} />
                  <Text style={styles.thinkingText}>L’IA Freshly réfléchit...</Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                placeholder="Posez votre question à l’IA..."
                placeholderTextColor={COLORS.textMuted}
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={() => sendMessage(chatInput)}
              />
              <TouchableOpacity
                style={styles.sendBtn}
                onPress={() => sendMessage(chatInput)}
                disabled={isAiThinking}
              >
                <Text style={styles.sendBtnText}>Envoyer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={cartModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCartModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Votre Panier Freshly</Text>
              <TouchableOpacity onPress={() => setCartModalVisible(false)}>
                <Text style={styles.closeModalText}>Fermer ✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalItemsList}>
              {Object.entries(cart).map(([id, qty]) => {
                const product = PRODUCTS.find((p) => p.id === id);
                if (!product || qty <= 0) return null;
                return (
                  <View key={id} style={styles.cartItemRow}>
                    <View style={styles.cartItemInfo}>
                      <Text style={styles.cartItemName}>{product.name}</Text>
                      <Text style={styles.cartItemSub}>
                        {(product.price * qty).toFixed(2)} DH ({qty} ×{' '}
                        {product.price.toFixed(2)} DH)
                      </Text>
                    </View>
                    <View style={styles.counterRow}>
                      <TouchableOpacity
                        onPress={() => removeFromCart(id)}
                        style={styles.counterBtn}
                      >
                        <Text style={styles.counterBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{qty}</Text>
                      <TouchableOpacity
                        onPress={() => addToCart(id)}
                        style={styles.counterBtn}
                      >
                        <Text style={styles.counterBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.summaryBox}>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Sous-total</Text>
                <Text style={styles.summaryValue}>
                  {getSubtotal().toFixed(2)} DH
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Livraison éclair</Text>
                <Text style={styles.summaryValue}>
                  {deliveryFee === 0
                    ? 'Offerte'
                    : `${deliveryFee.toFixed(2)} DH`}
                </Text>
              </View>
              <View style={[styles.summaryLine, styles.totalLine]}>
                <Text style={styles.grandTotalLabel}>Total à payer</Text>
                <Text style={styles.grandTotalValue}>{grandTotal} DH</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.confirmOrderBtn}
              onPress={handleCheckout}
            >
              <Text style={styles.confirmOrderText}>
                Confirmer la commande • {grandTotal} DH
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    paddingTop: Platform.OS === 'android' ? 16 : 10,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
  },
  brandTextCol: {
    flex: 1,
  },
  logoImage: {
    width: 46,
    height: 46,
    borderRadius: 13,
    marginRight: 10,
    backgroundColor: COLORS.nightBlue,
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.surface,
    letterSpacing: 0.8,
  },
  slogan: {
    fontSize: 10,
    color: COLORS.warmGold,
    fontStyle: 'italic',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '56%',
  },
  promosNavBtn: {
    backgroundColor: 'rgba(255, 168, 0, 0.16)',
    borderWidth: 1,
    borderColor: COLORS.warmGold,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
  },
  promosNavText: {
    color: COLORS.warmGold,
    fontWeight: '800',
    fontSize: 11,
  },
  loginNavBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 16,
    maxWidth: 95,
  },
  loginNavText: {
    color: COLORS.nightBlue,
    fontWeight: '800',
    fontSize: 11,
  },
  speedBadge: {
    backgroundColor: COLORS.electricOrange,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 16,
  },
  speedBadgeText: {
    color: COLORS.surface,
    fontWeight: '700',
    fontSize: 11,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textDark,
  },
  clearSearchText: {
    fontSize: 15,
    color: COLORS.textMuted,
    paddingHorizontal: 6,
    fontWeight: '700',
  },
  promoBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.electricOrange,
    marginHorizontal: 16,
    marginTop: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.warmGold,
  },
  promoTextCol: {
    flex: 1,
    marginRight: 10,
  },
  promoTag: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.nightBlue,
    backgroundColor: COLORS.warmGold,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.surface,
  },
  promoSubtitle: {
    fontSize: 12,
    color: COLORS.surface,
    opacity: 0.92,
    marginTop: 2,
  },
  promoPill: {
    backgroundColor: COLORS.nightBlue,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  promoPillText: {
    color: COLORS.warmGold,
    fontWeight: '800',
    fontSize: 12,
  },
  categoriesWrapper: {
    marginTop: 12,
  },
  categoriesList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.nightBlue,
    borderColor: COLORS.nightBlue,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  categoryChipTextActive: {
    color: COLORS.warmGold,
  },
  gridContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 125,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  productCard: {
    width: '48.2%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  imageWrapper: {
    position: 'relative',
    marginBottom: 8,
  },
  productImage: {
    width: '100%',
    height: 110,
    borderRadius: 13,
  },
  productBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.nightBlue,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  productBadgeText: {
    color: COLORS.warmGold,
    fontSize: 10,
    fontWeight: '800',
  },
  productCategory: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.electricOrange,
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.electricOrange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusBtnText: {
    color: COLORS.surface,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  counterBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  counterBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  quantityText: {
    paddingHorizontal: 5,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  chatFab: {
    position: 'absolute',
    right: 16,
    bottom: 18,
    backgroundColor: COLORS.electricOrange,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 13,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.warmGold,
    zIndex: 15,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  chatFabAboveCart: {
    bottom: 92,
  },
  chatIconFrame: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.nightBlue,
    marginRight: 7,
    borderWidth: 1,
    borderColor: COLORS.warmGold,
  },
  chatFabIcon: {
    width: '100%',
    height: '100%',
  },
  chatFabText: {
    color: COLORS.surface,
    fontWeight: '800',
    fontSize: 13,
  },
  cartBar: {
    position: 'absolute',
    bottom: 18,
    left: 16,
    right: 16,
    backgroundColor: COLORS.nightBlue,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.warmGold,
    zIndex: 10,
  },
  cartBarCount: {
    color: COLORS.warmGold,
    fontSize: 12,
    fontWeight: '700',
  },
  cartBarTotal: {
    color: COLORS.surface,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  checkoutBtn: {
    backgroundColor: COLORS.electricOrange,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  checkoutText: {
    color: COLORS.surface,
    fontWeight: '800',
    fontSize: 13,
  },
  chatOverlay: {
    flex: 1,
    backgroundColor: 'rgba(19, 8, 94, 0.6)',
    justifyContent: 'flex-end',
  },
  chatCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    height: '78%',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chatHeaderBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatHeaderAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: COLORS.warmGold,
  },
  chatTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  chatSubtitle: {
    fontSize: 11,
    color: COLORS.electricOrange,
    fontWeight: '700',
  },
  chatClose: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  quickRow: {
    paddingVertical: 10,
    gap: 8,
  },
  quickChip: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  messagesList: {
    paddingVertical: 8,
    gap: 10,
    paddingBottom: 16,
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.nightBlue,
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 19,
  },
  botBubbleText: {
    color: COLORS.textDark,
    fontWeight: '500',
  },
  userBubbleText: {
    color: COLORS.surface,
    fontWeight: '600',
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  thinkingText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: COLORS.textDark,
  },
  sendBtn: {
    backgroundColor: COLORS.electricOrange,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnText: {
    color: COLORS.surface,
    fontWeight: '800',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(19, 8, 94, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  closeModalText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  modalItemsList: {
    maxHeight: 230,
  },
  cartItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cartItemInfo: {
    flex: 1,
    marginRight: 10,
  },
  cartItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  cartItemSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  totalLine: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  grandTotalValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.electricOrange,
  },
  confirmOrderBtn: {
    marginTop: 16,
    backgroundColor: COLORS.electricOrange,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  confirmOrderText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '800',
  },
});