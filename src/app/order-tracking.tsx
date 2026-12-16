import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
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
  border: '#E2E8F0',
};

// Coordonnées de démonstration (Oujda : Hub Freshly -> Adresse client)
const HUB_COORDS = { lat: 34.6867, lng: -1.9114 };
const DEST_COORDS = { lat: 34.6795, lng: -1.8965 };

export default function OrderTrackingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    orderId?: string;
    total?: string;
    itemsCount?: string;
    name?: string;
  }>();

  const orderId = params.orderId || 'FR-2026-8492';
  const totalAmount = params.total || '0.00';
  const itemsCount = params.itemsCount || '1';
  const customerName =
    typeof params.name === 'string' && params.name.trim().length > 0
      ? params.name.trim()
      : 'Client Freshly';

  // Progression du livreur entre 0 (Hub) et 1 (Client)
  const [progress, setProgress] = useState<number>(0.25);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => (prev < 1 ? Math.min(1, Number((prev + 0.05).toFixed(2))) : 1));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  const courierCoords = useMemo(() => {
    const lat = HUB_COORDS.lat + (DEST_COORDS.lat - HUB_COORDS.lat) * progress;
    const lng = HUB_COORDS.lng + (DEST_COORDS.lng - HUB_COORDS.lng) * progress;
    return { lat, lng };
  }, [progress]);

  const etaMinutes = Math.max(1, Math.round((1 - progress) * 15));
  const statusLabel =
    progress >= 1
      ? 'Livré à votre porte'
      : progress >= 0.45
      ? 'Livreur en route ⚡'
      : 'Préparation & départ éclair';

  const mapHtml = useMemo(() => {
    const centerLat = (HUB_COORDS.lat + DEST_COORDS.lat) / 2;
    const centerLng = (HUB_COORDS.lng + DEST_COORDS.lng) / 2;

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #e5e7eb; }
    .pin {
      display: flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; border-radius: 50%;
      font-size: 16px; font-weight: 800; color: #fff;
      border: 2.5px solid #FFA800; box-shadow: 0 3px 10px rgba(0,0,0,0.28);
    }
    .hub { background: #13085E; }
    .courier { background: #FF7A00; width: 40px; height: 40px; font-size: 19px; }
    .dest { background: #16A34A; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const hub = [${HUB_COORDS.lat}, ${HUB_COORDS.lng}];
    const dest = [${DEST_COORDS.lat}, ${DEST_COORDS.lng}];
    const courier = [${courierCoords.lat}, ${courierCoords.lng}];

    L.polyline([hub, dest], {
      color: '#13085E',
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.75
    }).addTo(map);

    L.polyline([hub, courier], {
      color: '#FF7A00',
      weight: 5,
      opacity: 0.95
    }).addTo(map);

    L.marker(hub, {
      icon: L.divIcon({ className: '', html: '<div class="pin hub">F</div>', iconSize: [34, 34], iconAnchor: [17, 17] })
    }).addTo(map).bindPopup('Freshly Hub');

    L.marker(dest, {
      icon: L.divIcon({ className: '', html: '<div class="pin dest">📍</div>', iconSize: [34, 34], iconAnchor: [17, 17] })
    }).addTo(map).bindPopup('${customerName.replace(/'/g, '')}');

    L.marker(courier, {
      icon: L.divIcon({ className: '', html: '<div class="pin courier">🛵</div>', iconSize: [40, 40], iconAnchor: [20, 20] })
    }).addTo(map).bindPopup('Livreur Freshly');
  </script>
</body>
</html>`;
  }, [courierCoords.lat, courierCoords.lng, customerName]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.topRow}>
          <Text style={styles.orderId}>COMMANDE #{orderId}</Text>
          <View style={styles.liveBadge}>
            <Text style={styles.liveText}>● CARTE LIVE</Text>
          </View>
        </View>
        <Text style={styles.title}>Commande confirmée !</Text>
        <Text style={styles.subtitle}>
          {customerName} • {itemsCount} article(s) • {totalAmount} DH
        </Text>
      </View>

      <View style={styles.mapContainer}>
        {Platform.OS === 'web' ? (
          <iframe
            srcDoc={mapHtml}
            title="Suivi livreur Freshly"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
            }}
          />
        ) : (
          <View style={styles.nativeFallback}>
            <Text style={styles.nativeTitle}>Carte de livraison en direct</Text>
            <Text style={styles.nativeCoord}>
              Livreur : {courierCoords.lat.toFixed(4)}, {courierCoords.lng.toFixed(4)}
            </Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.round(progress * 100)}%` }]} />
            </View>
          </View>
        )}

        <View style={styles.floatingCard}>
          <View>
            <Text style={styles.statusLabel}>{statusLabel}</Text>
            <Text style={styles.coordSub}>
              Progression : {Math.round(progress * 100)}%
            </Text>
          </View>
          <View style={styles.etaBox}>
            <Text style={styles.etaText}>
              {progress >= 1 ? 'Arrivé' : `~${etaMinutes} min`}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.homeBtn}
          onPress={() =>
            router.replace({
              pathname: '/',
              params: customerName !== 'Client Freshly' ? { name: customerName } : {},
            })
          }
        >
          <Text style={styles.homeBtnText}>Retour à l’accueil Freshly</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.nightBlue,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 16 : 10,
    paddingBottom: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderId: {
    color: COLORS.warmGold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  liveBadge: {
    backgroundColor: 'rgba(255, 122, 0, 0.24)',
    borderWidth: 1,
    borderColor: COLORS.electricOrange,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  liveText: {
    color: COLORS.warmGold,
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    color: COLORS.surface,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 2,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  nativeFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  nativeTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  nativeCoord: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    marginBottom: 14,
  },
  barTrack: {
    width: '100%',
    height: 10,
    backgroundColor: '#CBD5E1',
    borderRadius: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: COLORS.electricOrange,
  },
  floatingCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: COLORS.nightBlue,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.warmGold,
  },
  statusLabel: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '800',
  },
  coordSub: {
    color: COLORS.warmGold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  etaBox: {
    backgroundColor: COLORS.electricOrange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  etaText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  bottomBar: {
    padding: 14,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  homeBtn: {
    backgroundColor: COLORS.electricOrange,
    paddingVertical: 14,
    borderRadius: 15,
    alignItems: 'center',
  },
  homeBtnText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '800',
  },
});