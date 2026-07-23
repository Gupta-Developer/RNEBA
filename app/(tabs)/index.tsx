import React, { useState, useCallback, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Image, Animated, Easing, RefreshControl, Linking } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiRequest, getToken } from '@/utils/api';
import { refreshState } from '@/utils/refreshState';
import { ThemedView } from '@/components/themed-view';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../auth';

interface Campaign {
  id: string;
  name: string;
  category: string;
  platforms: string;
  earning_rate: string;
  reward: string;
  description: string;
  long_description: string;
  tags: string;
  external_url: string;
  currency_symbol: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { user } = useAuth();
  const isFirstLoad = useRef(true);

  // Marquee Animation State
  const scrollAnim = useRef(new Animated.Value(0)).current;
  const [textWidth, setTextWidth] = useState(0);

  useEffect(() => {
    if (textWidth) {
      scrollAnim.setValue(0);
      const marqueeAnimation = Animated.loop(
        Animated.timing(scrollAnim, {
          toValue: -textWidth,
          duration: 5000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      marqueeAnimation.start();
      return () => marqueeAnimation.stop();
    }
  }, [textWidth]);

  const [refreshing, setRefreshing] = useState(false);

  const loadCampaigns = useCallback(async (showLoadingIndicator = false) => {
    try {
      if (showLoadingIndicator) {
        setLoading(true);
      }
      
      let userCountry = 'India';
      let countryParam = '';
      if (user) {
        try {
          const profileRes = await apiRequest('/profile');
          if (profileRes && profileRes.success && profileRes.profile?.country) {
            userCountry = profileRes.profile.country;
            countryParam = `?country=${encodeURIComponent(userCountry)}`;
          }
        } catch (profErr) {
          console.error('Failed to load profile for country filtering:', profErr);
        }
      }

      // Fetch campaigns from secure API based on user's country
      const apiCampaigns = await apiRequest(`/campaigns${countryParam}`);
      
      let submittedAppIds = new Set<string>();
      
      // 2. If logged in, fetch user's submissions to filter out completed ones
      if (user) {
        try {
          const submissions = await apiRequest('/submissions');
          if (Array.isArray(submissions)) {
            submissions.forEach(sub => {
              if (sub.appId) {
                submittedAppIds.add(sub.appId);
              }
            });
          }
        } catch (subErr) {
          console.error('Failed to load user submissions for filtering:', subErr);
        }
      }

      if (Array.isArray(apiCampaigns)) {
        // 3. Map API response schema to React Native expected UI state schema
        const mapped: Campaign[] = apiCampaigns
          .filter(c => !submittedAppIds.has(c.id))
          .filter(c => {
            const active = c.is_active !== undefined ? c.is_active : (c.isActive !== undefined ? c.isActive : true);
            return active === true || active === 'true' || active === 1 || active === '1';
          })
          .filter(c => {
            const tc = c.targetCountry || c.target_country || 'Global';
            return tc.toLowerCase() === 'global' || tc.toLowerCase() === userCountry.toLowerCase();
          })
          .map((c: any) => ({
            id: c.id,
            name: c.name,
            category: c.category,
            platforms: Array.isArray(c.platforms) ? c.platforms.join(',') : (c.platforms || ''),
            earning_rate: c.earningRate || '',
            reward: String(c.reward || '0.00'),
            description: c.description || '',
            long_description: c.longDescription || '',
            tags: Array.isArray(c.tags) ? c.tags.join(',') : (c.tags || ''),
            external_url: c.externalUrl || '',
            currency_symbol: c.currencySymbol || '$',
          }));
        setCampaigns(mapped);
      }
    } catch (error) {
      console.error('Failed to load campaigns:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (isFirstLoad.current || refreshState.campaignsDirty) {
        loadCampaigns(isFirstLoad.current);
        isFirstLoad.current = false;
        refreshState.campaignsDirty = false;
      }
    }, [loadCampaigns])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCampaigns(false);
    refreshState.campaignsDirty = false;
  }, [loadCampaigns]);

  const handleCardPress = (id: string) => {
    router.push({
      pathname: '/task-details',
      params: { id }
    });
  };

  // Category Icon Mapping matching website dropdown with official brand PNG logos
  const CATEGORY_ICONS: Record<string, string> = {
    'All': 'https://cdn-icons-png.flaticon.com/512/1683/1683050.png',
    'Gaming': 'https://cdn-icons-png.flaticon.com/512/686/686589.png',
    'App Install & Sign Up': 'https://cdn-icons-png.flaticon.com/512/888/888857.png',
    'LinkedIn Followers': 'https://cdn-icons-png.flaticon.com/512/174/174857.png',
    'Google Maps Reviews': 'https://cdn-icons-png.flaticon.com/512/355/355980.png',
    'Telegram Members': 'https://cdn-icons-png.flaticon.com/512/2111/2111646.png',
    'WhatsApp Members': 'https://cdn-icons-png.flaticon.com/512/733/733585.png',
    'Instagram Followers': 'https://cdn-icons-png.flaticon.com/512/2111/2111463.png',
    'Facebook Page Followers': 'https://cdn-icons-png.flaticon.com/512/733/733547.png',
    'Youtube Subscribers': 'https://cdn-icons-png.flaticon.com/512/1384/1384060.png',
    'Trustpilot Reviews': 'https://cdn-icons-png.flaticon.com/512/5968/5968925.png',
    'Justdial Reviews': 'https://cdn-icons-png.flaticon.com/512/3616/3616215.png',
    'Play Store Reviews': 'https://cdn-icons-png.flaticon.com/512/888/888857.png',
    'Custom Task': 'https://cdn-icons-png.flaticon.com/512/3524/3524659.png',
    'Surveys': 'https://cdn-icons-png.flaticon.com/512/2643/2643512.png',
    'App Testing': 'https://cdn-icons-png.flaticon.com/512/2921/2921226.png',
    'Passive': 'https://cdn-icons-png.flaticon.com/512/2489/2489756.png'
  };

  const getCategoryIcon = (category: string) => {
    return CATEGORY_ICONS[category] || 'https://cdn-icons-png.flaticon.com/512/2643/2643512.png';
  };

  // Get unique categories present in the campaigns
  const categories = ['All', ...Array.from(new Set(campaigns.map(c => c.category).filter(Boolean)))];

  // Filter campaigns based on selected category
  const filteredCampaigns = selectedCategory === 'All'
    ? campaigns
    : campaigns.filter(c => c.category === selectedCategory);

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.contentContainer} 
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Logo Header */}
      <View style={styles.header}>
        <Text style={styles.logoText}>
          <Text style={{ color: '#3A5998' }}>EarnBy</Text>
          <Text style={{ color: '#EAA812' }}>Apps</Text>
          <Text style={{ color: '#3A5998' }}>↗</Text>
        </Text>
        <Text style={styles.subtitle}>World&apos;s Largest Earning App</Text>
      </View>

      {/* Marquee Banner */}
      <View style={styles.marqueeBanner}>
        <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: scrollAnim }] }}>
          <View onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}>
            <Text numberOfLines={1} style={styles.marqueeText}>
              {"Limited time offers\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
            </Text>
          </View>
          <Text numberOfLines={1} style={styles.marqueeText}>
            {"Limited time offers\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
          </Text>
          <Text numberOfLines={1} style={styles.marqueeText}>
            {"Limited time offers\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
          </Text>
          <Text numberOfLines={1} style={styles.marqueeText}>
            {"Limited time offers\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
          </Text>
        </Animated.View>
      </View>

      {/* Category Dropdown Selector */}
      {!loading && campaigns.length > 0 && (
        <View style={styles.dropdownContainer}>
          <TouchableOpacity
            style={styles.dropdownButton}
            activeOpacity={0.85}
            onPress={() => setDropdownOpen(!dropdownOpen)}
          >
            <View style={styles.dropdownButtonLeft}>
              <Image
                source={{ uri: getCategoryIcon(selectedCategory) }}
                style={{ width: 22, height: 22, marginRight: 10, resizeMode: 'contain' }}
              />
              <Text style={styles.dropdownButtonText}>
                {selectedCategory}
              </Text>
            </View>
            <Text style={styles.dropdownArrow}>{dropdownOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {dropdownOpen && (
            <View style={styles.dropdownList}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.dropdownItem,
                    selectedCategory === category && styles.activeDropdownItem
                  ]}
                  onPress={() => {
                    setSelectedCategory(category);
                    setDropdownOpen(false);
                  }}
                >
                  <Image
                    source={{ uri: getCategoryIcon(category) }}
                    style={{ width: 20, height: 20, marginRight: 10, resizeMode: 'contain' }}
                  />
                  <Text style={[
                    styles.dropdownItemText,
                    selectedCategory === category && styles.activeDropdownItemText
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Section Title */}
      <Text style={styles.sectionTitle}>
        {selectedCategory === 'All' ? 'All Offers' : `${selectedCategory} Offers`}
      </Text>

      {/* Active Offer Cards */}
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginVertical: 32 }} />
      ) : filteredCampaigns.length === 0 ? (
        <View style={styles.noTasksContainer}>
          <Text style={[styles.disabledText, { textAlign: 'center', marginBottom: 16 }]}>
            No task available right now come back later
          </Text>
          <TouchableOpacity 
            style={styles.createTaskBanner}
            onPress={async () => {
              try {
                const token = await getToken();
                if (token) {
                  const { API_BASE_URL } = require('@/utils/api');
                  const webHost = API_BASE_URL.split('/api')[0];
                  const autoLoginUrl = `${webHost}/mobile-auth?token=${encodeURIComponent(token)}&callbackUrl=${encodeURIComponent('/partner/create-campaign')}`;
                  await Linking.openURL(autoLoginUrl);
                } else {
                  await Linking.openURL('https://www.earnbyapps.com/partner/create-campaign');
                }
              } catch (err) {
                await Linking.openURL('https://www.earnbyapps.com/partner/create-campaign');
              }
            }}
            activeOpacity={0.9}
          >
            <View style={styles.bannerHeader}>
              <Text style={styles.bannerEmoji}>🚀</Text>
              <Text style={styles.bannerTitle}>Earn Money From Tasks</Text>
            </View>
            <Text style={styles.bannerSubtitle}>
              Or Publish Your Own Tasks For Free!
            </Text>
            <View style={styles.bannerCTA}>
              <Text style={styles.bannerCTAText}>Join or Create Task! ↗</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        filteredCampaigns.map((campaign, idx) => (
          <TouchableOpacity
            key={campaign.id}
            activeOpacity={0.9}
            style={styles.card}
            onPress={() => handleCardPress(campaign.id)}
          >
            {/* Top row: Logo, details, reward */}
            <View style={styles.cardTopRow}>
              {/* Logo Box with Brand Icon */}
              <View style={styles.logoBox}>
                <Image
                  source={{ uri: getCategoryIcon(campaign.category) }}
                  style={{ width: 36, height: 36, resizeMode: 'contain' }}
                />
              </View>

              {/* Description / Badges in place of task name (styled like task name) */}
              <View style={styles.detailsContainer}>
                {campaign.tags ? (
                  <Text style={styles.campaignNameText}>
                    {campaign.tags.split(',').filter(Boolean).map(t => t.trim()).join(', ')}
                  </Text>
                ) : (
                  <Text style={styles.campaignNameText}>
                    {campaign.category}
                  </Text>
                )}
              </View>

              {/* Coin Price */}
              <View style={styles.rewardBadge}>
                <Text style={styles.rewardText}>
                  {campaign.currency_symbol || '₹'} {Number(campaign.reward).toFixed(0)}
                </Text>
              </View>
            </View>

            {/* Footer row: Offer Badge on Left */}
            <View style={styles.cardFooter}>
              <View style={styles.offerTag}>
                <Text style={styles.offerTagText}>Offer {idx + 1}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}

      {/* Placeholders */}
      <View style={[styles.card, styles.disabledCard]}>
        <View style={styles.cardTopRow}>
          <View style={styles.iconPlaceholderBox}>
            <Text style={{ fontSize: 24 }}>🎁</Text>
          </View>
          <View style={styles.detailsContainer}>
            <Text style={styles.disabledText}>New offers coming soon...</Text>
          </View>
          <View style={styles.coinPlaceholder}>
            <Text style={styles.disabledCoinText}>₹</Text>
          </View>
        </View>
        <View style={styles.stayTunedButton}>
          <Text style={styles.stayTunedText}>Stay Tuned</Text>
        </View>
      </View>

      <View style={[styles.card, styles.disabledCard, { marginBottom: 30 }]}>
        <View style={styles.cardTopRow}>
          <View style={styles.iconPlaceholderBox}>
            <Text style={{ fontSize: 24 }}>🎁</Text>
          </View>
          <View style={styles.detailsContainer}>
            <Text style={styles.disabledText}>New offers coming soon...</Text>
          </View>
          <View style={styles.coinPlaceholder}>
            <Text style={styles.disabledCoinText}>₹</Text>
          </View>
        </View>
        <View style={styles.stayTunedButton}>
          <Text style={styles.stayTunedText}>Stay Tuned</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 4,
  },
  marqueeBanner: {
    backgroundColor: '#FFEE55',
    paddingVertical: 3,
    marginHorizontal: -16,
    marginBottom: 20,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  marqueeText: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#000',
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  dropdownContainer: {
    marginBottom: 20,
    zIndex: 1000,
    elevation: 1000,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#3B5998',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  dropdownButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownButtonIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  dropdownButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B5998',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#3B5998',
    fontWeight: 'bold',
  },
  dropdownList: {
    marginTop: 6,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  activeDropdownItem: {
    backgroundColor: '#EBF2FF',
  },
  dropdownItemIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  dropdownItemText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#444',
  },
  activeDropdownItemText: {
    fontWeight: 'bold',
    color: '#3B5998',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
    marginBottom: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  disabledCard: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsContainer: {
    flex: 1,
    paddingHorizontal: 12,
  },
  campaignNameText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 2,
  },
  tagBadge: {
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F3C63F',
  },
  tagBadgeText: {
    color: '#B27B00',
    fontSize: 11,
    fontWeight: 'bold',
  },
  categoryBadge: {
    backgroundColor: '#EBF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3B5998',
  },
  categoryBadgeText: {
    color: '#3B5998',
    fontSize: 11,
    fontWeight: 'bold',
  },
  offerTitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  rewardBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rewardText: {
    color: '#2E7D32',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  offerTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  offerTagText: {
    color: '#4B5563',
    fontSize: 11,
    fontWeight: 'bold',
  },
  dbTag: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dbTagText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  disabledText: {
    fontSize: 15,
    fontStyle: 'italic',
    color: '#888',
  },
  iconPlaceholderBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coinPlaceholder: {
    backgroundColor: '#D0D0D0',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledCoinText: {
    fontSize: 16,
    color: '#666',
  },
  stayTunedButton: {
    backgroundColor: '#A0A0A0',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 8,
  },
  stayTunedText: {
    color: '#E0E0E0',
    fontWeight: 'bold',
    fontSize: 15,
  },
  noTasksContainer: {
    alignItems: 'center',
    marginVertical: 12,
    width: '100%',
  },
  createTaskBanner: {
    backgroundColor: '#3B5998',
    borderRadius: 16,
    padding: 22,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
    borderWidth: 1.5,
    borderColor: '#2D4373',
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  bannerEmoji: {
    fontSize: 26,
    marginRight: 12,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  bannerSubtitle: {
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    fontWeight: '500',
  },
  bannerCTA: {
    backgroundColor: '#EAA812',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#EAA812',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  bannerCTAText: {
    color: '#3B5998',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
