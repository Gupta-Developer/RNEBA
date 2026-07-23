import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { useAuth } from '../auth';
import { apiRequest } from '@/utils/api';
import { refreshState } from '@/utils/refreshState';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Localization from 'expo-localization';

const ISO_TO_COUNTRY: Record<string, string> = {
  'AD': 'Andorra',
  'AE': 'United Arab Emirates',
  'AF': 'Afghanistan',
  'AG': 'Antigua and Barbuda',
  'AL': 'Albania',
  'AM': 'Armenia',
  'AO': 'Angola',
  'AR': 'Argentina',
  'AT': 'Austria',
  'AU': 'Australia',
  'AZ': 'Azerbaijan',
  'BA': 'Bosnia and Herzegovina',
  'BB': 'Barbados',
  'BD': 'Bangladesh',
  'BE': 'Belgium',
  'BF': 'Burkina Faso',
  'BG': 'Bulgaria',
  'BH': 'Bahrain',
  'BI': 'Burundi',
  'BJ': 'Benin',
  'BN': 'Brunei',
  'BO': 'Bolivia',
  'BR': 'Brazil',
  'BS': 'Bahamas',
  'BT': 'Bhutan',
  'BW': 'Botswana',
  'BY': 'Belarus',
  'BZ': 'Belize',
  'CA': 'Canada',
  'CD': 'Congo',
  'CF': 'Central African Republic',
  'CG': 'Congo',
  'CH': 'Switzerland',
  'CI': 'Ivory Coast',
  'CL': 'Chile',
  'CM': 'Cameroon',
  'CN': 'China',
  'CO': 'Colombia',
  'CR': 'Costa Rica',
  'CU': 'Cuba',
  'CV': 'Cape Verde',
  'CY': 'Cyprus',
  'CZ': 'Czech Republic',
  'DE': 'Germany',
  'DJ': 'Djibouti',
  'DK': 'Denmark',
  'DM': 'Dominica',
  'DO': 'Dominican Republic',
  'DZ': 'Algeria',
  'EC': 'Ecuador',
  'EE': 'Estonia',
  'EG': 'Egypt',
  'ER': 'Eritrea',
  'ES': 'Spain',
  'ET': 'Ethiopia',
  'FI': 'Finland',
  'FJ': 'Fiji',
  'FR': 'France',
  'GA': 'Gabon',
  'GB': 'United Kingdom',
  'GD': 'Grenada',
  'GE': 'Georgia',
  'GH': 'Ghana',
  'GM': 'Gambia',
  'GN': 'Guinea',
  'GQ': 'Equatorial Guinea',
  'GR': 'Greece',
  'GT': 'Guatemala',
  'GW': 'Guinea-Bissau',
  'GY': 'Guyana',
  'HN': 'Honduras',
  'HR': 'Croatia',
  'HT': 'Haiti',
  'HU': 'Hungary',
  'ID': 'Indonesia',
  'IE': 'Ireland',
  'IL': 'Israel',
  'IN': 'India',
  'IQ': 'Iraq',
  'IR': 'Iran',
  'IS': 'Iceland',
  'IT': 'Italy',
  'JM': 'Jamaica',
  'JO': 'Jordan',
  'JP': 'Japan',
  'KE': 'Kenya',
  'KG': 'Kyrgyzstan',
  'KH': 'Cambodia',
  'KI': 'Kiribati',
  'KP': 'Korea, North',
  'KR': 'Korea, South',
  'KW': 'Kuwait',
  'KZ': 'Kazakhstan',
  'LA': 'Laos',
  'LB': 'Lebanon',
  'LC': 'Saint Lucia',
  'LI': 'Liechtenstein',
  'LK': 'Sri Lanka',
  'LR': 'Liberia',
  'LS': 'Lesotho',
  'LT': 'Lithuania',
  'LU': 'Luxembourg',
  'LV': 'Latvia',
  'LY': 'Libya',
  'MA': 'Morocco',
  'MC': 'Monaco',
  'MD': 'Moldova',
  'ME': 'Montenegro',
  'MG': 'Madagascar',
  'MH': 'Marshall Islands',
  'MK': 'North Macedonia',
  'ML': 'Mali',
  'MM': 'Myanmar',
  'MN': 'Mongolia',
  'MR': 'Mauritania',
  'MT': 'Malta',
  'MU': 'Mauritius',
  'MV': 'Maldives',
  'MW': 'Malawi',
  'MX': 'Mexico',
  'MY': 'Malaysia',
  'MZ': 'Mozambique',
  'NA': 'Namibia',
  'NE': 'Niger',
  'NG': 'Nigeria',
  'NI': 'Nicaragua',
  'NL': 'Netherlands',
  'NO': 'Norway',
  'NP': 'Nepal',
  'NR': 'Nauru',
  'NZ': 'New Zealand',
  'OM': 'Oman',
  'PA': 'Panama',
  'PE': 'Peru',
  'PG': 'Papua New Guinea',
  'PH': 'Philippines',
  'PK': 'Pakistan',
  'PL': 'Poland',
  'PT': 'Portugal',
  'PW': 'Palau',
  'PY': 'Paraguay',
  'QA': 'Qatar',
  'RO': 'Romania',
  'RS': 'Serbia',
  'RU': 'Russia',
  'RW': 'Rwanda',
  'SA': 'Saudi Arabia',
  'SB': 'Solomon Islands',
  'SC': 'Seychelles',
  'SD': 'Sudan',
  'SE': 'Sweden',
  'SG': 'Singapore',
  'SI': 'Slovenia',
  'SK': 'Slovakia',
  'SL': 'Sierra Leone',
  'SM': 'San Marino',
  'SN': 'Senegal',
  'SO': 'Somalia',
  'SR': 'Suriname',
  'SS': 'South Sudan',
  'ST': 'Sao Tome and Principe',
  'SV': 'El Salvador',
  'SY': 'Syria',
  'SZ': 'Eswatini',
  'TD': 'Chad',
  'TG': 'Togo',
  'TH': 'Thailand',
  'TJ': 'Tajikistan',
  'TL': 'Timor-Leste',
  'TM': 'Turkmenistan',
  'TN': 'Tunisia',
  'TO': 'Tonga',
  'TR': 'Turkey',
  'TT': 'Trinidad and Tobago',
  'TV': 'Tuvalu',
  'TW': 'Taiwan',
  'TZ': 'Tanzania',
  'UA': 'Ukraine',
  'UG': 'Uganda',
  'US': 'United States',
  'UY': 'Uruguay',
  'UZ': 'Uzbekistan',
  'VA': 'Vatican City',
  'VC': 'Saint Vincent and the Grenadines',
  'VE': 'Venezuela',
  'VN': 'Vietnam',
  'VU': 'Vanuatu',
  'WS': 'Samoa',
  'YE': 'Yemen',
  'ZA': 'South Africa',
  'ZM': 'Zambia',
  'ZW': 'Zimbabwe'
};


interface UserProfile {
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  country: string;
  payment_method: string;
  payment_details: string;
  balance: number;
}

interface PaymentMethod {
  id: number;
  name: string;
  label: string;
  placeholder: string;
}

interface PaymentDetailsJSON {
  upiId?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
}

const COUNTRY_CODES: Record<string, string> = {
  'Afghanistan': '+93',
  'Albania': '+355',
  'Algeria': '+213',
  'Andorra': '+376',
  'Angola': '+244',
  'Antigua and Barbuda': '+1',
  'Argentina': '+54',
  'Armenia': '+374',
  'Australia': '+61',
  'Austria': '+43',
  'Azerbaijan': '+994',
  'Bahamas': '+1',
  'Bahrain': '+973',
  'Bangladesh': '+880',
  'Barbados': '+1',
  'Belarus': '+375',
  'Belgium': '+32',
  'Belize': '+501',
  'Benin': '+229',
  'Bhutan': '+975',
  'Bolivia': '+591',
  'Bosnia and Herzegovina': '+387',
  'Botswana': '+267',
  'Brazil': '+55',
  'Brunei': '+673',
  'Bulgaria': '+359',
  'Burkina Faso': '+226',
  'Burundi': '+257',
  'Cambodia': '+855',
  'Cameroon': '+237',
  'Canada': '+1',
  'Cape Verde': '+238',
  'Central African Republic': '+236',
  'Chad': '+235',
  'Chile': '+56',
  'China': '+86',
  'Colombia': '+57',
  'Comoros': '+269',
  'Congo': '+242',
  'Costa Rica': '+506',
  'Croatia': '+385',
  'Cuba': '+53',
  'Cyprus': '+357',
  'Czech Republic': '+420',
  'Denmark': '+45',
  'Djibouti': '+253',
  'Dominica': '+1',
  'Dominican Republic': '+1',
  'Ecuador': '+593',
  'Egypt': '+20',
  'El Salvador': '+503',
  'Equatorial Guinea': '+240',
  'Eritrea': '+291',
  'Estonia': '+372',
  'Eswatini': '+268',
  'Ethiopia': '+251',
  'Fiji': '+679',
  'Finland': '+358',
  'France': '+33',
  'Gabon': '+241',
  'Gambia': '+220',
  'Georgia': '+995',
  'Germany': '+49',
  'Ghana': '+233',
  'Greece': '+30',
  'Grenada': '+1',
  'Guatemala': '+502',
  'Guinea': '+224',
  'Guinea-Bissau': '+245',
  'Guyana': '+592',
  'Haiti': '+509',
  'Honduras': '+504',
  'Hungary': '+36',
  'Iceland': '+354',
  'India': '+91',
  'Indonesia': '+62',
  'Iran': '+98',
  'Iraq': '+964',
  'Ireland': '+353',
  'Israel': '+972',
  'Italy': '+39',
  'Jamaica': '+1',
  'Japan': '+81',
  'Jordan': '+962',
  'Kazakhstan': '+7',
  'Kenya': '+254',
  'Kiribati': '+686',
  'Korea, North': '+850',
  'Korea, South': '+82',
  'Kuwait': '+965',
  'Kyrgyzstan': '+996',
  'Laos': '+856',
  'Latvia': '+371',
  'Lebanon': '+961',
  'Lesotho': '+266',
  'Liberia': '+231',
  'Libya': '+218',
  'Liechtenstein': '+423',
  'Lithuania': '+370',
  'Luxembourg': '+352',
  'Madagascar': '+261',
  'Malawi': '+265',
  'Malaysia': '+60',
  'Maldives': '+960',
  'Mali': '+223',
  'Malta': '+356',
  'Marshall Islands': '+692',
  'Mauritania': '+222',
  'Mauritius': '+230',
  'Mexico': '+52',
  'Micronesia': '+691',
  'Moldova': '+373',
  'Monaco': '+377',
  'Mongolia': '+976',
  'Montenegro': '+382',
  'Morocco': '+212',
  'Mozambique': '+258',
  'Myanmar': '+95',
  'Namibia': '+264',
  'Nauru': '+674',
  'Nepal': '+977',
  'Netherlands': '+31',
  'New Zealand': '+64',
  'Nicaragua': '+505',
  'Niger': '+227',
  'Nigeria': '+234',
  'North Macedonia': '+389',
  'Norway': '+47',
  'Oman': '+968',
  'Pakistan': '+92',
  'Palau': '+680',
  'Palestine': '+970',
  'Panama': '+507',
  'Papua New Guinea': '+675',
  'Paraguay': '+595',
  'Peru': '+51',
  'Philippines': '+63',
  'Poland': '+48',
  'Portugal': '+351',
  'Qatar': '+974',
  'Romania': '+40',
  'Russia': '+7',
  'Rwanda': '+250',
  'Saint Kitts and Nevis': '+1',
  'Saint Lucia': '+1',
  'Saint Vincent and the Grenadines': '+1',
  'Samoa': '+685',
  'San Marino': '+378',
  'Sao Tome and Principe': '+239',
  'Saudi Arabia': '+966',
  'Senegal': '+221',
  'Serbia': '+381',
  'Seychelles': '+248',
  'Sierra Leone': '+232',
  'Singapore': '+65',
  'Slovakia': '+421',
  'Slovenia': '+386',
  'Solomon Islands': '+677',
  'Somalia': '+252',
  'South Africa': '+27',
  'South Sudan': '+211',
  'Spain': '+34',
  'Sri Lanka': '+94',
  'Sudan': '+249',
  'Suriname': '+597',
  'Sweden': '+46',
  'Switzerland': '+41',
  'Syria': '+963',
  'Taiwan': '+886',
  'Tajikistan': '+992',
  'Tanzania': '+255',
  'Thailand': '+66',
  'Timor-Leste': '+670',
  'Togo': '+228',
  'Tonga': '+676',
  'Trinidad and Tobago': '+1',
  'Tunisia': '+216',
  'Turkey': '+90',
  'Turkmenistan': '+993',
  'Tuvalu': '+688',
  'Uganda': '+256',
  'Ukraine': '+380',
  'United Arab Emirates': '+971',
  'United Kingdom': '+44',
  'United States': '+1',
  'Uruguay': '+598',
  'Uzbekistan': '+998',
  'Vanuatu': '+678',
  'Vatican City': '+379',
  'Venezuela': '+58',
  'Vietnam': '+84',
  'Yemen': '+967',
  'Zambia': '+260',
  'Zimbabwe': '+263'
};

const COUNTRIES = Object.keys(COUNTRY_CODES).sort();

export default function ProfileScreen() {
  const { logout, user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form local states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentDetails, setPaymentDetails] = useState('');
  const [country, setCountry] = useState('India');
  const [availableMethods, setAvailableMethods] = useState<PaymentMethod[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  // Structured Payment States
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');

  // Country Detection States
  const [countryConfirmed, setCountryConfirmed] = useState(false);
  const [detectedCountry, setDetectedCountry] = useState('');
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [detectingCountry, setDetectingCountry] = useState(false);

  const detectCountry = async () => {
    setDetectingCountry(true);
    let detected = 'India';
    try {
      const response = await fetch('https://ipapi.co/json/');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      if (data && data.error) {
        throw new Error(data.reason || 'API returned an error');
      }
      if (data && data.country_name) {
        detected = data.country_name;
      }
    } catch (e) {
      console.warn('IP country lookup failed, trying device locale:', e);
      try {
        const locales = Localization.getLocales();
        if (locales && locales.length > 0) {
          const regionCode = locales[0].regionCode;
          if (regionCode) {
            const matchedName = ISO_TO_COUNTRY[regionCode.toUpperCase()];
            if (matchedName) {
              detected = matchedName;
            }
          }
        }
      } catch (locErr) {
        console.warn('Device locale country lookup failed:', locErr);
      }
    }
    setDetectedCountry(detected);
    setDetectingCountry(false);
    return detected;
  };


  useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      try {
        const result = await apiRequest('/profile');
        if (result && result.success && result.profile) {
          const p = result.profile;
          setProfile({
            full_name: p.fullName || '',
            email: p.email || '',
            phone: p.phone || '',
            gender: p.gender || '',
            country: p.country || 'India',
            payment_method: p.paymentMethod || '',
            payment_details: p.paymentDetails || '',
            balance: Number(p.balance || 0),
          });
          setFullName(p.fullName || '');
          setPhone(p.phone || '');
          setGender(p.gender || '');
          setPaymentMethod(p.paymentMethod || '');
          setPaymentDetails(p.paymentDetails || '');
          setCountry(p.country || 'India');
          if (p.country) {
            setCountryConfirmed(true);
          }

          // Parse JSON fields from paymentDetails
          try {
            const parsed = JSON.parse(p.paymentDetails || '{}');
            if (parsed && typeof parsed === 'object' && ('upiId' in parsed || 'bankName' in parsed || 'bankAccountNumber' in parsed || 'bankIfsc' in parsed)) {
              setUpiId(parsed.upiId || '');
              setBankName(parsed.bankName || '');
              setBankAccountNumber(parsed.bankAccountNumber || '');
              setBankIfsc(parsed.bankIfsc || '');
            } else {
              setUpiId(p.paymentDetails || '');
            }
          } catch (e) {
            setUpiId(p.paymentDetails || '');
          }
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [user]);

  useEffect(() => {
    async function fetchPaymentMethods() {
      if (!country) return;
      setLoadingMethods(true);
      try {
        const result = await apiRequest(`/payment-methods?country=${encodeURIComponent(country)}`);
        if (result && result.success && Array.isArray(result.methods)) {
          setAvailableMethods(result.methods);
        } else {
          setAvailableMethods([]);
        }
      } catch (error) {
        console.error('Failed to fetch payment methods:', error);
        setAvailableMethods([]);
      } finally {
        setLoadingMethods(false);
      }
    }
    fetchPaymentMethods();
  }, [country]);

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Validation Error', 'Full Name is required.');
      return;
    }
    if (!paymentMethod) {
      Alert.alert('Validation Error', 'Payment Method is required.');
      return;
    }
    const isUPI = paymentMethod.toLowerCase().includes('upi') || paymentMethod === 'UPI/Bank';
    const isBank = paymentMethod.toLowerCase().includes('bank') || paymentMethod === 'UPI/Bank';

    if (isUPI && !upiId.trim()) {
      Alert.alert('Validation Error', 'UPI ID is required.');
      return;
    }
    if (isBank) {
      if (!bankName.trim()) {
        Alert.alert('Validation Error', 'Bank Account Name is required.');
        return;
      }
      if (!bankAccountNumber.trim()) {
        Alert.alert('Validation Error', 'Bank Account Number is required.');
        return;
      }
      if (!bankIfsc.trim()) {
        Alert.alert('Validation Error', 'Bank IFSC Code is required.');
        return;
      }
    }
    setSaving(true);
    try {
      const updatedDetails = JSON.stringify({
        upiId: upiId.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankIfsc: bankIfsc.trim()
      });

      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          gender: gender.trim(),
          paymentMethod: paymentMethod || 'UPI/Bank',
          paymentDetails: updatedDetails,
          country: country
        })
      });
      
      // Check if country was changed to dirty campaigns list
      if (profile?.country !== country) {
        refreshState.campaignsDirty = true;
      }
      
      // Update local profile state
      if (profile) {
        setProfile({
          ...profile,
          full_name: fullName.trim(),
          phone: phone.trim(),
          gender: gender.trim(),
          payment_method: paymentMethod || 'UPI/Bank',
          payment_details: updatedDetails,
          country: country
        });
      }
      setPaymentDetails(updatedDetails);
      setPaymentMethod(paymentMethod || 'UPI/Bank');
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (err) {
      console.error('Failed to save profile changes:', err);
      Alert.alert('Error', 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setGender(profile.gender || '');
      setPaymentMethod(profile.payment_method || '');
      setPaymentDetails(profile.payment_details || '');

      // Reset individual payment states from JSON
      try {
        const parsed = JSON.parse(profile.payment_details || '{}');
        if (parsed && typeof parsed === 'object' && ('upiId' in parsed || 'bankName' in parsed || 'bankAccountNumber' in parsed || 'bankIfsc' in parsed)) {
          setUpiId(parsed.upiId || '');
          setBankName(parsed.bankName || '');
          setBankAccountNumber(parsed.bankAccountNumber || '');
          setBankIfsc(parsed.bankIfsc || '');
        } else {
          setUpiId(profile.payment_details || '');
          setBankName('');
          setBankAccountNumber('');
          setBankIfsc('');
        }
      } catch (e) {
        setUpiId(profile.payment_details || '');
        setBankName('');
        setBankAccountNumber('');
        setBankIfsc('');
      }
    }
    setIsEditing(false);
  };

  const isUPI = paymentMethod ? (paymentMethod.toLowerCase().includes('upi') || paymentMethod === 'UPI/Bank') : false;
  const isBank = paymentMethod ? (paymentMethod.toLowerCase().includes('bank') || paymentMethod === 'UPI/Bank') : false;

  const activeMethod = availableMethods.find(m => m.name === paymentMethod);
  const detailsPlaceholder = activeMethod?.placeholder || "e.g. UPI ID or Account details";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Header */}
      {isEditing ? (
        <View style={styles.editHeader}>
          <TouchableOpacity onPress={handleCancel} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.editHeaderTitle}>Edit Profile</Text>
        </View>
      ) : (
        <View style={styles.header}>
          <Text style={styles.logoText}>
            <Text style={{ color: '#3A5998' }}>EarnBy</Text>
            <Text style={{ color: '#EAA812' }}>Apps</Text>
            <Text style={{ color: '#3A5998' }}>↗</Text>
          </Text>
        </View>
      )}

      {/* Page Title */}
      {!isEditing && (
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>My Profile</Text>
        </View>
      )}

      {/* Info/Form List */}
      {loading ? (
        <ActivityIndicator size="large" color="#3B5998" style={{ marginVertical: 32 }} />
      ) : isEditing ? (
        <View>
          {/* Banner Card */}
          <View style={styles.bannerCard}>
            <Text style={styles.bannerTitle}>Update Your Profile</Text>
            <Text style={styles.bannerSubtitle}>Keep your information up to date for better experience</Text>
          </View>

          {/* Form Fields */}
          <View style={styles.formContainer}>
            {/* Full Name Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="person-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Full Name</Text>
                <Text style={styles.asterisk}> *</Text>
              </View>
              <View style={styles.inputContainer}>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  style={styles.textInput}
                  placeholder="Ashish Gupta"
                  placeholderTextColor="#A0AEC0"
                />
              </View>
            </View>

            {/* Email Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="mail-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Email Address</Text>
              </View>
              <View style={[styles.inputContainer, styles.readOnlyInputContainer]}>
                <Text style={styles.readOnlyText}>{profile?.email || user}</Text>
              </View>
            </View>

            {/* Country Selection Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="location-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Country</Text>
                <Text style={styles.asterisk}> *</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View 
                  style={[
                    styles.inputContainer, 
                    { flex: 1 },
                    countryConfirmed && styles.readOnlyInputContainer
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[styles.textInput, countryConfirmed && styles.readOnlyText]}>
                      {country || 'Select Country'}
                    </Text>
                    {!countryConfirmed && (
                      <Ionicons name="location-outline" size={18} color="#A0AEC0" />
                    )}
                  </View>
                </View>
                {!countryConfirmed && (
                  <TouchableOpacity 
                    style={{
                      backgroundColor: '#EBF2FF',
                      borderRadius: 12,
                      padding: 12,
                      marginLeft: 8,
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#D2Dbe8',
                    }}
                    onPress={async () => {
                      const detected = await detectCountry();
                      setShowConfirmationModal(true);
                    }}
                    disabled={detectingCountry}
                  >
                    {detectingCountry ? (
                      <ActivityIndicator size="small" color="#3B5998" />
                    ) : (
                      <Ionicons name="locate" size={20} color="#3B5998" />
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Phone Number Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="call-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Phone Number</Text>
              </View>
              <View style={styles.inputContainer}>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  style={styles.textInput}
                  placeholder="Enter phone number"
                  placeholderTextColor="#A0AEC0"
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            {/* Gender Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="person-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Gender</Text>
              </View>
              <TouchableOpacity 
                style={styles.inputContainer}
                onPress={() => setShowGenderPicker(true)}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.textInput}>
                    {gender || 'Select Gender'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#5D6EB2" />
                </View>
              </TouchableOpacity>
            </View>

            {/* Payment Method Field */}
            <View style={styles.formField}>
              <View style={styles.fieldLabelRow}>
                <Ionicons name="card-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                <Text style={styles.fieldLabel}>Payment Method</Text>
                <Text style={styles.asterisk}> *</Text>
              </View>
              <TouchableOpacity 
                style={[styles.inputContainer, loadingMethods && styles.readOnlyInputContainer]}
                onPress={() => !loadingMethods && setShowPicker(true)}
                disabled={loadingMethods}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  {loadingMethods ? (
                    <ActivityIndicator size="small" color="#5D6EB2" />
                  ) : (
                    <Text style={styles.textInput}>
                      {availableMethods.find(m => m.name === paymentMethod)?.name || paymentMethod || 'Select Payment Method'}
                    </Text>
                  )}
                  <Ionicons name="chevron-down" size={18} color="#5D6EB2" />
                </View>
              </TouchableOpacity>
            </View>

            {/* Conditional UPI ID Field */}
            {isUPI && (
              <View style={styles.formField}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="wallet-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                  <Text style={styles.fieldLabel}>UPI ID</Text>
                  <Text style={styles.asterisk}> *</Text>
                </View>
                <View style={styles.inputContainer}>
                  <TextInput
                    value={upiId}
                    onChangeText={setUpiId}
                    style={styles.textInput}
                    placeholder={activeMethod?.placeholder || "UPI ID or UPI Phone Number"}
                    placeholderTextColor="#A0AEC0"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            )}

            {/* Conditional Bank Fields */}
            {isBank && (
              <>
                {/* Bank Account Name Field */}
                <View style={styles.formField}>
                  <View style={styles.fieldLabelRow}>
                    <Ionicons name="business-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                    <Text style={styles.fieldLabel}>Bank Account Name</Text>
                    {paymentMethod !== 'UPI/Bank' && <Text style={styles.asterisk}> *</Text>}
                  </View>
                  <View style={styles.inputContainer}>
                    <TextInput
                      value={bankName}
                      onChangeText={setBankName}
                      style={styles.textInput}
                      placeholder="Enter your bank account name"
                      placeholderTextColor="#A0AEC0"
                    />
                  </View>
                </View>

                {/* Bank Account Number Field */}
                <View style={styles.formField}>
                  <View style={styles.fieldLabelRow}>
                    <View style={styles.hashIconBox}>
                      <Text style={styles.hashIconText}>#</Text>
                    </View>
                    <Text style={styles.fieldLabel}>Bank Account Number</Text>
                    {paymentMethod !== 'UPI/Bank' && <Text style={styles.asterisk}> *</Text>}
                  </View>
                  <View style={styles.inputContainer}>
                    <TextInput
                      value={bankAccountNumber}
                      onChangeText={setBankAccountNumber}
                      style={styles.textInput}
                      placeholder="Enter your bank account number"
                      placeholderTextColor="#A0AEC0"
                      keyboardType="number-pad"
                    />
                  </View>
                </View>

                {/* Bank IFSC Code Field */}
                <View style={styles.formField}>
                  <View style={styles.fieldLabelRow}>
                    <Ionicons name="grid-outline" size={18} color="#5D6EB2" style={styles.fieldIcon} />
                    <Text style={styles.fieldLabel}>Bank IFSC Code</Text>
                    {paymentMethod !== 'UPI/Bank' && <Text style={styles.asterisk}> *</Text>}
                  </View>
                  <View style={styles.inputContainer}>
                    <TextInput
                      value={bankIfsc}
                      onChangeText={setBankIfsc}
                      style={styles.textInput}
                      placeholder="Enter your bank IFSC code"
                      placeholderTextColor="#A0AEC0"
                      autoCapitalize="characters"
                    />
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.listContainer}>
          {/* Full Name Field */}
          <View style={styles.infoCard}>
            <View style={styles.iconBox}><Text style={styles.iconText}>👤</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Full Name</Text>
              <Text style={styles.value}>{profile?.full_name}</Text>
            </View>
          </View>

          {/* Email Address Field */}
          <View style={[styles.infoCard, styles.disabledCard]}>
            <View style={styles.iconBox}><Text style={styles.iconText}>✉️</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Email Address (Read-only)</Text>
              <Text style={[styles.value, { color: '#666' }]}>{profile?.email || user}</Text>
            </View>
          </View>

          {/* Country Field */}
          <View style={styles.infoCard}>
            <View style={styles.iconBox}><Text style={styles.iconText}>📍</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Country</Text>
              <Text style={styles.value}>{profile?.country || 'India'}</Text>
            </View>
          </View>

          {/* Phone Number Field */}
          <View style={styles.infoCard}>
            <View style={styles.iconBox}><Text style={styles.iconText}>📞</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Phone Number</Text>
              <Text style={[styles.value, !profile?.phone && styles.placeholderValue]}>
                {profile?.phone ? (profile.phone.startsWith('+') ? profile.phone : `${COUNTRY_CODES[profile.country || 'India'] || ''} ${profile.phone}`) : 'Not set'}
              </Text>
            </View>
          </View>

          {/* Gender Field */}
          <View style={styles.infoCard}>
            <View style={styles.iconBox}><Text style={styles.iconText}>👤</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Gender</Text>
              <Text style={[styles.value, !profile?.gender && styles.placeholderValue]}>
                {profile?.gender || 'Not set'}
              </Text>
            </View>
          </View>

          {/* Payment Method Field */}
          <View style={styles.infoCard}>
            <View style={styles.iconBox}><Text style={styles.iconText}>💳</Text></View>
            <View style={styles.textContainer}>
              <Text style={styles.label}>Payment Method</Text>
              <Text style={[styles.value, !profile?.payment_method && styles.placeholderValue]}>
                {profile?.payment_method || 'Not set'}
              </Text>
            </View>
          </View>

          {/* UPI ID Field */}
          {isUPI ? (
            <View style={styles.infoCard}>
              <View style={styles.iconBox}><Text style={styles.iconText}>📱</Text></View>
              <View style={styles.textContainer}>
                <Text style={styles.label}>UPI ID</Text>
                <Text style={[styles.value, !upiId && styles.placeholderValue]}>
                  {upiId || 'Not set'}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Bank Account Name Field */}
          {isBank && bankName ? (
            <View style={styles.infoCard}>
              <View style={styles.iconBox}><Text style={styles.iconText}>🏛️</Text></View>
              <View style={styles.textContainer}>
                <Text style={styles.label}>Bank Account Name</Text>
                <Text style={styles.value}>{bankName}</Text>
              </View>
            </View>
          ) : null}

          {/* Bank Account Number Field */}
          {isBank && bankAccountNumber ? (
            <View style={styles.infoCard}>
              <View style={styles.iconBox}><Text style={styles.iconText}>#</Text></View>
              <View style={styles.textContainer}>
                <Text style={styles.label}>Bank Account Number</Text>
                <Text style={styles.value}>{bankAccountNumber}</Text>
              </View>
            </View>
          ) : null}

          {/* Bank IFSC Code Field */}
          {isBank && bankIfsc ? (
            <View style={styles.infoCard}>
              <View style={styles.iconBox}><Text style={styles.iconText}>⚃</Text></View>
              <View style={styles.textContainer}>
                <Text style={styles.label}>Bank IFSC Code</Text>
                <Text style={styles.value}>{bankIfsc}</Text>
              </View>
            </View>
          ) : null}
        </View>
      )}

      {/* Action Buttons (Edit / Save / Cancel / Logout) */}
      {isEditing ? (
        <View style={styles.editActionContainer}>
          <TouchableOpacity 
            style={[styles.saveButton, saving && { backgroundColor: '#7A91C2' }]} 
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.cancelButton} 
            onPress={handleCancel}
            disabled={saving}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.buttonGroup}>
          <TouchableOpacity 
            style={styles.editButton} 
            onPress={async () => {
              setIsEditing(true);
              if (!countryConfirmed) {
                const detected = await detectCountry();
                setCountry(detected);
                setShowConfirmationModal(true);
              }
            }}
          >
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutButton} onPress={logout}>
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Gender Picker Modal */}
      <Modal
        visible={showGenderPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowGenderPicker(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowGenderPicker(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Gender</Text>
              <TouchableOpacity onPress={() => setShowGenderPicker(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {['Male', 'Female', 'Other'].map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[
                    styles.modalItem,
                    gender === g && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setGender(g);
                    setShowGenderPicker(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    gender === g && styles.modalItemTextSelected
                  ]}>
                    {g}
                  </Text>
                  {gender === g && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Custom Picker Modal */}
      <Modal
        visible={showPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowPicker(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Payment Method</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {availableMethods.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.modalItem,
                    paymentMethod === method.name && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setPaymentMethod(method.name);
                    setShowPicker(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    paymentMethod === method.name && styles.modalItemTextSelected
                  ]}>
                    {method.name}
                  </Text>
                  {paymentMethod === method.name && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
              {availableMethods.length === 0 && (
                <Text style={styles.noMethodsText}>
                  No payment methods available for {country}.
                </Text>
              )}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Country Picker Modal */}
      <Modal
        visible={showCountryPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowCountryPicker(false);
          setCountrySearch('');
        }}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => {
            setShowCountryPicker(false);
            setCountrySearch('');
          }}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country</Text>
              <TouchableOpacity onPress={() => {
                setShowCountryPicker(false);
                setCountrySearch('');
              }}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={countrySearch}
              onChangeText={setCountrySearch}
              style={styles.searchBar}
              placeholder="Search country..."
              placeholderTextColor="#AAA"
            />
            <ScrollView style={styles.modalList}>
              {COUNTRIES.filter(c => c.toLowerCase().includes(countrySearch.toLowerCase())).map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.modalItem,
                    country === c && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setCountry(c);
                    setCountryConfirmed(true);
                    setPaymentMethod(''); // Reset payment method when country changes
                    setCountrySearch('');
                    setShowCountryPicker(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    country === c && styles.modalItemTextSelected
                  ]}>
                    {c}
                  </Text>
                  {country === c && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
      {/* Country Detection Confirmation Modal */}
      <Modal
        visible={showConfirmationModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowConfirmationModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowConfirmationModal(false)}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            style={[styles.modalContent, { padding: 24, paddingBottom: 32 }]}
          >
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <Ionicons name="location" size={48} color="#3B5998" />
              <Text style={[styles.modalTitle, { marginTop: 12, textAlign: 'center' }]}>Confirm Your Country</Text>
            </View>
            
            {detectingCountry ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator size="large" color="#3B5998" />
                <Text style={{ textAlign: 'center', marginTop: 12, color: '#666' }}>Detecting location...</Text>
              </View>
            ) : (
              <>
                <Text style={{ fontSize: 16, color: '#333', textAlign: 'center', lineHeight: 24, marginBottom: 24 }}>
                  We detected your country as <Text style={{ fontWeight: 'bold', color: '#3B5998' }}>{detectedCountry}</Text>. Is this correct?
                </Text>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { flex: 1, marginRight: 8, marginBottom: 0 }]}
                    onPress={() => {
                      setShowConfirmationModal(false);
                      setShowCountryPicker(true);
                    }}
                  >
                    <Text style={styles.cancelButtonText}>No, Change</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.saveButton, { flex: 1, marginLeft: 8, marginBottom: 0 }]}
                    onPress={() => {
                      setCountry(detectedCountry);
                      setCountryConfirmed(true);
                      setShowConfirmationModal(false);
                    }}
                  >
                    <Text style={styles.saveButtonText}>Yes, Correct</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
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
    paddingBottom: 40,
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
  titleRow: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  balanceCard: {
    backgroundColor: '#FFEE55',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#EAA812',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '900',
    color: '#000',
  },
  listContainer: {
    marginBottom: 24,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  disabledCard: {
    backgroundColor: '#F7F7F7',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#EBF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 18,
    color: '#3B5998',
  },
  textContainer: {
    flex: 1,
    paddingLeft: 16,
  },
  label: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    fontWeight: 'bold',
  },
  value: {
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
  },
  placeholderValue: {
    color: '#AAA',
    fontWeight: 'normal',
  },
  editableCard: {
    borderColor: '#3B5998',
    backgroundColor: '#fff',
    borderWidth: 1.5,
  },
  editingDisabledCard: {
    opacity: 0.5,
    backgroundColor: '#F7F7F7',
  },
  inputField: {
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#3B5998',
    paddingVertical: 4,
    width: '100%',
    backgroundColor: 'transparent',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#3B5998',
    width: '100%',
    backgroundColor: 'transparent',
  },
  countryCodeText: {
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
    marginRight: 8,
    paddingVertical: 4,
  },
  phoneInputField: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
    paddingVertical: 4,
  },
  saveButton: {
    backgroundColor: '#3B5998',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  editButton: {
    backgroundColor: '#3B5998',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    borderWidth: 1.5,
    borderColor: '#888',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
  editActionContainer: {
    marginTop: 8,
  },
  buttonGroup: {
    marginTop: 8,
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#3B5998',
    paddingVertical: 4,
    width: '100%',
    backgroundColor: 'transparent',
  },
  disabledDropdown: {
    opacity: 0.6,
  },
  dropdownSelectorText: {
    fontSize: 16,
    color: '#000',
    fontWeight: 'bold',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#3B5998',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#3B5998',
    fontWeight: 'bold',
  },
  modalList: {
    paddingHorizontal: 16,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalItemSelected: {
    backgroundColor: '#F5F8FF',
  },
  modalItemText: {
    fontSize: 16,
    color: '#333',
  },
  modalItemTextSelected: {
    fontWeight: 'bold',
    color: '#3B5998',
  },
  checkmark: {
    fontSize: 16,
    color: '#3B5998',
    fontWeight: 'bold',
  },
  noMethodsText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#888',
    marginVertical: 24,
  },
  searchBar: {
    backgroundColor: '#F3F5F9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D2Dbe8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginVertical: 12,
    fontSize: 16,
    color: '#000',
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 16,
  },
  backButton: {
    marginRight: 16,
  },
  backArrowText: {
    fontSize: 24,
    color: '#000',
  },
  editHeaderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
  },
  bannerCard: {
    backgroundColor: '#6C7EBF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
  },
  bannerTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  bannerSubtitle: {
    color: '#FFF',
    fontSize: 14,
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  formContainer: {
    marginBottom: 24,
  },
  formField: {
    marginBottom: 20,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fieldIcon: {
    marginRight: 8,
  },
  hashIconBox: {
    width: 18,
    alignItems: 'center',
    marginRight: 8,
  },
  hashIconText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#5D6EB2',
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D3748',
  },
  asterisk: {
    fontSize: 16,
    color: '#E53E3E',
  },
  inputContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  readOnlyInputContainer: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  textInput: {
    fontSize: 16,
    color: '#2D3748',
    padding: 0,
    outlineStyle: 'none',
  },
  readOnlyText: {
    fontSize: 16,
    color: '#718096',
  },
});
