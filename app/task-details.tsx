import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image, Platform, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiRequest } from '@/utils/api';
import { refreshState } from '@/utils/refreshState';
import { ThemedView } from '@/components/themed-view';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { WebView } from 'react-native-webview';
import { useAuth } from './auth';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Clipboard from 'expo-clipboard';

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
  video_url?: string;
  logo_url?: string;
  referral_code?: string;
}

const getYoutubeEmbedUrl = (url: string): string | null => {
  if (!url) return null;
  
  let videoId = '';
  
  // Handle youtube.com/shorts/ID
  if (url.includes('youtube.com/shorts/')) {
    const parts = url.split('youtube.com/shorts/');
    const id = parts[1]?.split(/[?#]/)[0];
    if (id) videoId = id;
  }
  
  // Handle youtube.com/watch?v=ID
  else if (url.includes('youtube.com/watch')) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) {
      videoId = match[2];
    }
  }
  
  // Handle youtu.be/ID
  else if (url.includes('youtu.be/')) {
    const parts = url.split('youtu.be/');
    const id = parts[1]?.split(/[?#]/)[0];
    if (id) videoId = id;
  }
  
  // Handle raw embed urls or fallback
  else if (url.includes('youtube.com/embed/')) {
    const parts = url.split('youtube.com/embed/');
    const id = parts[1]?.split(/[?#]/)[0];
    if (id) videoId = id;
  }
  
  if (videoId) {
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  }
  
  return null;
};

export default function TaskDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedFileUri, setSelectedFileUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    async function loadCampaign() {
      if (!id) return;
      try {
        const result = await apiRequest('/campaigns');
        if (Array.isArray(result)) {
          const found = result.find(c => c.id === id);
          if (found) {
            setCampaign({
              id: found.id,
              name: found.name,
              category: found.category,
              platforms: Array.isArray(found.platforms) ? found.platforms.join(',') : (found.platforms || ''),
              earning_rate: found.earningRate || '',
              reward: String(found.reward || '0.00'),
              description: found.description || '',
              long_description: found.longDescription || '',
              tags: Array.isArray(found.tags) ? found.tags.join(',') : (found.tags || ''),
              external_url: found.externalUrl || found.external_url || '',
              currency_symbol: found.currencySymbol || '$',
              video_url: found.videoUrl || found.video_url || '',
              logo_url: found.logoUrl || found.logo_url || '',
              referral_code: found.referralCode || found.referral_code || '',
            });
          } else {
            Alert.alert('Error', 'Campaign not found.');
          }
        }
      } catch (error) {
        console.error('Failed to load campaign details:', error);
      } finally {
        setLoading(false);
      }
    }
    loadCampaign();
  }, [id]);

  const handleChooseFile = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert('Permission Denied', 'Permission to access media library is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        const originalUri = selectedAsset.uri;
        const fileName = selectedAsset.fileName || originalUri.split('/').pop() || 'proof_file';

        // Perform aggressive compression immediately if it's an image
        const isVideo = originalUri.toLowerCase().endsWith('.mp4') || originalUri.toLowerCase().endsWith('.mov');
        let finalUri = originalUri;

        if (!isVideo) {
          try {
            // Compress the image: Resize to max width 1080px and set quality to 0.2 (extremely compact but readable text)
            const manipulated = await ImageManipulator.manipulateAsync(
              originalUri,
              [{ resize: { width: 1080 } }],
              { compress: 0.2, format: ImageManipulator.SaveFormat.JPEG }
            );
            finalUri = manipulated.uri;
          } catch (compressErr) {
            console.error('Error compressing image:', compressErr);
          }
        }

        setSelectedFile(fileName);
        setSelectedFileUri(finalUri);
        Alert.alert('File Selected', `${fileName} has been chosen and optimized.`);
      }
    } catch (err) {
      console.error('Error choosing file:', err);
      Alert.alert('Error', 'Failed to select file from media library.');
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Error', 'Please log in to submit a task.');
      return;
    }
    if (!selectedFile || !selectedFileUri) {
      Alert.alert('Error', 'Please upload a screenshot or recording first.');
      return;
    }
    if (!campaign) return;

    setSubmitting(true);
    try {
      // 1. Call backend API to request secure signature
      const signatureData = await apiRequest('/upload-signature', {
        method: 'POST',
      });

      const { signature, timestamp, apiKey, cloudName, folder } = signatureData;

      if (!signature || !timestamp || !apiKey || !cloudName) {
        throw new Error('Could not retrieve secure upload credentials.');
      }

      // 2. Prepare FormData for direct upload to Cloudinary
      const fileUri = selectedFileUri;
      const extension = fileUri.split('.').pop() || 'jpg';
      const isVideo = fileUri.toLowerCase().endsWith('.mp4') || fileUri.toLowerCase().endsWith('.mov');
      const fileType = isVideo ? 'video/mp4' : `image/${extension === 'png' ? 'png' : 'jpeg'}`;

      const formData = new FormData();
      if (Platform.OS === 'web') {
        const response = await fetch(fileUri);
        const fileBlob = await response.blob();
        formData.append('file', fileBlob, selectedFile);
      } else {
        formData.append('file', {
          uri: fileUri,
          name: selectedFile,
          type: fileType,
        } as any);
      }

      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder || 'earnbyapps_proofs');

      // 3. Direct upload to Cloudinary (completely bypassing our server)
      const resourceType = isVideo ? 'video' : 'image';
      const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

      const uploadResponse = await fetch(cloudinaryUrl, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!uploadResponse.ok) {
        const errText = await uploadResponse.text();
        throw new Error(`Direct upload failed: ${errText}`);
      }

      const uploadResult = await uploadResponse.json();
      const publicId = uploadResult.public_id;
      const secureUrl = uploadResult.secure_url;

      if (!publicId) {
        throw new Error('Failed to retrieve upload reference from storage.');
      }

      // 4. Send the unique public_id and secure URL to backend database to complete submission
      await apiRequest('/submissions', {
        method: 'POST',
        body: JSON.stringify({
          appId: campaign.id,
          proof: publicId,
          proofType: isVideo ? 'video' : 'image',
          proofUrl: secureUrl,
          referralSlotId: null,
          originAppId: 'earnbyapps-mobile'
        })
      });

      setIsSubmitted(true);
      refreshState.campaignsDirty = true;
    } catch (error: any) {
      console.error('Failed to submit task:', error);
      if (Platform.OS === 'web') {
        alert(error.message || 'Failed to submit the task. Please try again.');
      } else {
        Alert.alert('Submission Error', error.message || 'Failed to submit the task. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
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

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!campaign) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.stepText}>Campaign not found.</Text>
      </View>
    );
  }

  // Parse long description into steps (split by newlines if applicable)
  const steps = campaign.long_description
    ? campaign.long_description.split('\n').filter(s => s.trim().length > 0)
    : ['Complete registration and verification requirements.'];

  if (isSubmitted) {
    return (
      <View style={styles.successContainer}>
        {/* Header */}
        <View style={styles.successHeader}>
          <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.backButton}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.successHeaderTitle}>Task Completed</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.successScroll} showsVerticalScrollIndicator={false}>
          {/* Confetti Card */}
          <View style={styles.successCard}>
            <Image
              source={require('../assets/images/handshake_confetti.png')}
              style={styles.successImage}
            />
            <Text style={styles.successCardTitle}>Thank you for</Text>
            <Text style={styles.successCardTitle}>completing the task.</Text>
          </View>

          {/* Badges Row */}
          <View style={styles.badgesRow}>
            <View style={styles.badgeItem}>
              <View style={styles.badgeIconBox}>
                <Ionicons name="time-outline" size={32} color="#EAA812" />
              </View>
              <Text style={styles.badgeLabel}>On Time</Text>
              <Text style={styles.badgeLabel}>Payments</Text>
            </View>

            <View style={styles.badgeItem}>
              <View style={styles.badgeIconBox}>
                <Ionicons name="shield-checkmark-outline" size={32} color="#EAA812" />
              </View>
              <Text style={styles.badgeLabel}>Trusted</Text>
            </View>

            <View style={styles.badgeItem}>
              <View style={styles.badgeIconBox}>
                <Ionicons name="ribbon-outline" size={32} color="#EAA812" />
              </View>
              <Text style={styles.badgeLabel}>100%</Text>
              <Text style={styles.badgeLabel}>Reliable</Text>
            </View>
          </View>

          {/* You will get paid text */}
          <Text style={styles.paymentTimelineText}>
            You will get paid in 24 hours.
          </Text>

          {/* CTA Button */}
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => router.replace('/(tabs)')}
          >
            <Text style={styles.ctaButtonText}>Check out more offers &gt;</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Offers Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Offer Details Card */}
        <View style={styles.offerCard}>
          <View style={styles.cardBody}>
            {/* Logo box */}
            <View style={[styles.logoBox, styles.logoWhite, { overflow: 'hidden' }]}>
              <Image
                source={{ uri: campaign.logo_url || getCategoryIcon(campaign.category) }}
                style={campaign.logo_url ? { width: '100%', height: '100%', resizeMode: 'cover' } : { width: 44, height: 44, resizeMode: 'contain' }}
              />
            </View>

            {/* Offer name */}
            <View style={styles.titleContainer}>
              <Text style={styles.offerName}>{campaign.name}</Text>
            </View>

            {/* Price amount */}
            <View style={styles.amountContainer}>
              <Text style={styles.amountText}>
                {campaign.currency_symbol || '$'}{Number(campaign.reward).toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Video Guide (YouTube / Shorts) */}
        {campaign.video_url ? (
          <TouchableOpacity 
            style={[styles.linkButton, styles.videoButton]} 
            onPress={() => {
              if (campaign.video_url) {
                Linking.openURL(campaign.video_url).catch(() => 
                  Alert.alert('Error', 'Failed to open video link.')
                );
              }
            }}
          >
            <Ionicons name="logo-youtube" size={20} color="#FF0000" style={{ marginRight: 8 }} />
            <Text style={styles.videoButtonText}>Understand How to Avail via video</Text>
          </TouchableOpacity>
        ) : null}

        {/* How to Avail Section */}
        <Text style={styles.sectionHeading}>How to Avail</Text>
        <View style={styles.stepsContainer}>
          {(() => {
            const renderStepWithReferralCode = (step: string, referralCode?: string) => {
              if (!referralCode || (!step.includes('{referral_code}') && !step.includes('referral_code'))) {
                return (
                  <Text style={styles.stepText}>
                    • {step}
                  </Text>
                );
              }
              
              const parts = step.split(/\{referral_code\}|referral_code/);
              
              const handleCopy = async () => {
                await Clipboard.setStringAsync(referralCode);
                Alert.alert('Copied', 'Referral code copied to clipboard!');
              };
              
              return (
                <Text style={styles.stepText}>
                  •{' '}
                  {parts.map((part, i) => (
                    <React.Fragment key={i}>
                      {part}
                      {i < parts.length - 1 && (
                        <Text
                          style={{
                            color: '#3B5998',
                            fontWeight: 'bold',
                            backgroundColor: '#EBF2FF',
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 4,
                            borderWidth: 1,
                            borderColor: '#C4D6F2',
                          }}
                          onPress={handleCopy}
                        >
                          {' '}{referralCode}{' '}
                          <Ionicons name="copy-outline" size={14} color="#3B5998" />
                          {' '}
                        </Text>
                      )}
                    </React.Fragment>
                  ))}
                </Text>
              );
            };

            return steps.map((step, idx) => (
              <React.Fragment key={idx}>
                {renderStepWithReferralCode(step, campaign.referral_code)}
              </React.Fragment>
            ));
          })()}
        </View>

        {/* Task Link Button */}
        {campaign.external_url ? (
          <TouchableOpacity 
            style={styles.linkButton} 
            onPress={() => {
              if (campaign.external_url) {
                Linking.openURL(campaign.external_url).catch(() => 
                  Alert.alert('Error', 'Failed to open task link.')
                );
              }
            }}
          >
            <Text style={styles.linkButtonText}>Follow this link</Text>
          </TouchableOpacity>
        ) : null}

        {/* Upload Media Section */}
        <Text style={styles.sectionHeading}>Upload Media</Text>
        <TouchableOpacity style={styles.uploadContainer} onPress={handleChooseFile}>
          <Text style={styles.uploadIcon}>📤</Text>
          <Text style={styles.uploadTitle}>
            {selectedFile ? selectedFile : 'Choose File To Upload'}
          </Text>
          <Text style={styles.uploadSubtext}>
            (Supports MP4, JPG, PNG and JPEG up to 20MB)
          </Text>
        </TouchableOpacity>

        {/* Submit Button */}
        <TouchableOpacity 
          style={[styles.submitButton, submitting && { backgroundColor: '#7A91C2' }]} 
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  backButton: {
    padding: 4,
  },
  backArrow: {
    fontSize: 24,
    color: '#000',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  offerCard: {
    backgroundColor: '#EBF2FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D0E2FF',
    marginBottom: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  cardBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#3B5998',
    borderBottomLeftRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  cardBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoPurple: {
    backgroundColor: '#4E0A60',
  },
  logoWhite: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  logoText: {
    color: '#00FF66',
    fontWeight: 'bold',
    fontSize: 24,
  },
  logoTextFibe: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  titleContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  offerName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  amountContainer: {
    backgroundColor: '#E6F4EA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: '#B7E1CD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountText: {
    fontWeight: '800',
    fontSize: 16,
    color: '#137333',
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
    marginTop: 8,
  },
  stepsContainer: {
    marginBottom: 20,
  },
  stepText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#333',
    marginBottom: 6,
  },
  linkButton: {
    borderWidth: 1.5,
    borderColor: '#3B5998',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    marginBottom: 12,
  },
  linkButtonText: {
    color: '#3B5998',
    fontSize: 16,
    fontWeight: 'bold',
  },
  videoButton: {
    borderColor: '#FF0000',
    backgroundColor: '#FFF0F0',
    marginBottom: 24,
  },
  videoButtonText: {
    color: '#FF0000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadContainer: {
    borderWidth: 1.5,
    borderColor: '#3B5998',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 24,
    alignItems: 'center',
    backgroundColor: '#F4F7FF',
    marginBottom: 32,
  },
  uploadIcon: {
    fontSize: 28,
    marginBottom: 8,
    color: '#3B5998',
  },
  uploadTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  uploadSubtext: {
    fontSize: 12,
    color: '#777',
  },
  submitButton: {
    backgroundColor: '#3B5998',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    elevation: 2,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  videoEmbedContainer: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    backgroundColor: '#000',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  nativeVideoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
  },
  nativeVideoPlaceholderText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  successContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  successHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  successScroll: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
    alignItems: 'center',
  },
  successCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 24,
    width: '100%',
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 36,
  },
  successImage: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  successCardTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#3B5998',
    textAlign: 'center',
    lineHeight: 34,
  },
  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 32,
  },
  badgeItem: {
    alignItems: 'center',
    width: 90,
  },
  badgeIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgeLabel: {
    fontSize: 12,
    color: '#4A5568',
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 16,
  },
  paymentTimelineText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    marginBottom: 40,
  },
  ctaButton: {
    backgroundColor: '#3B5998',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  ctaButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
