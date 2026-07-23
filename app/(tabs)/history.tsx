import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Image, Linking } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAuth } from '../auth';
import { apiRequest } from '@/utils/api';

interface UserSubmission {
  id: string;
  app_name: string;
  app_id: string;
  reward: number;
  proof: string;
  status: 'Pending' | 'Paid' | 'Rejected';
  created_at: string;
  category: string;
}

const safeParseDate = (dateString: string): Date | null => {
  if (!dateString || dateString === 'Just now') return null;
  
  // 1. Try parsing directly (works for ISO strings)
  const d = new Date(dateString);
  if (!isNaN(d.getTime())) return d;
  
  // 2. Try parsing slash formats (DD/MM/YYYY or MM/DD/YYYY)
  const slashParts = dateString.split('/');
  if (slashParts.length === 3) {
    const day = parseInt(slashParts[0], 10);
    const month = parseInt(slashParts[1], 10) - 1;
    const year = parseInt(slashParts[2], 10);
    const parsed = new Date(year, month, day);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // 3. Try parsing text dates (e.g., "Jul 4, 2026" or "4 Jul 2026")
  const cleaned = dateString.replace(/,/g, '');
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    
    let day = NaN;
    let monthIdx = -1;
    let year = NaN;
    
    const firstPartNum = parseInt(parts[0], 10);
    if (!isNaN(firstPartNum)) {
      day = firstPartNum;
      monthIdx = months.indexOf(parts[1].toLowerCase().substring(0, 3));
      year = parseInt(parts[2], 10);
    } else {
      monthIdx = months.indexOf(parts[0].toLowerCase().substring(0, 3));
      day = parseInt(parts[1], 10);
      year = parseInt(parts[2], 10);
    }
    
    if (monthIdx !== -1 && !isNaN(day) && !isNaN(year)) {
      let hour = 0;
      let minute = 0;
      if (parts[3]) {
        const timeParts = parts[3].split(':');
        if (timeParts.length >= 2) {
          hour = parseInt(timeParts[0], 10);
          minute = parseInt(timeParts[1], 10);
          if (parts[4] && parts[4].toLowerCase() === 'pm' && hour < 12) hour += 12;
          if (parts[4] && parts[4].toLowerCase() === 'am' && hour === 12) hour = 0;
        }
      }
      const parsed = new Date(year, monthIdx, day, hour, minute);
      if (!isNaN(parsed.getTime())) return parsed;
    }
  }
  
  return null;
};

const isSubmissionOverdue = (dateString: string): boolean => {
  const submissionDate = safeParseDate(dateString);
  if (!submissionDate) return false;
  const seventyTwoHoursMs = 72 * 60 * 60 * 1000;
  const elapsedMs = Date.now() - submissionDate.getTime();
  return elapsedMs >= seventyTwoHoursMs;
};

interface CountdownTimerProps {
  created_at: string;
  status: 'Pending' | 'Paid' | 'Rejected';
  appName: string;
  userEmail: string;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({ created_at, status, appName, userEmail }) => {
  const [timerText, setTimerText] = useState('');

  useEffect(() => {
    if (status !== 'Pending') {
      setTimerText('');
      return;
    }

    const calculateTime = () => {
      try {
        const submissionDate = safeParseDate(created_at);
        if (!submissionDate) {
          setTimerText('Expected Payout: Upto 72 hours');
          return;
        }
        
        const seventyTwoHoursMs = 72 * 60 * 60 * 1000;
        const elapsedMs = Date.now() - submissionDate.getTime();
        const remainingMs = seventyTwoHoursMs - elapsedMs;

        if (remainingMs <= 0) {
          setTimerText('overdue');
          return;
        }

        const hours = Math.floor(remainingMs / (3600 * 1000));
        const minutes = Math.floor((remainingMs % (3600 * 1000)) / (60 * 1000));
        setTimerText(`Expected Payout in: ${hours}h ${minutes}m`);
      } catch {
        setTimerText('Expected Payout: Upto 72 hours');
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 30000);
    return () => clearInterval(interval);
  }, [created_at, status]);

  if (status !== 'Pending') return null;

  if (timerText === 'overdue') {
    const emailSubject = encodeURIComponent(`Task Payout Delay: ${appName}`);
    const emailBody = encodeURIComponent(
      `Hello EarnByApps Support Team,\n\n` +
      `I am writing to request payout assistance for my completed task.\n\n` +
      `Task Details:\n` +
      `- Task/App Name: ${appName}\n` +
      `- Registered Email: ${userEmail}\n\n` +
      `It has been more than 72 hours since I submitted this task, and the payment is currently showing as delayed. Please verify and approve the payout.\n\n` +
      `Thank you!`
    );
    const mailtoUrl = `mailto:support@earnbyapps.com?subject=${emailSubject}&body=${emailBody}`;

    return (
      <TouchableOpacity 
        onPress={() => Linking.openURL(mailtoUrl)}
        activeOpacity={0.7}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: 4,
        }}
      >
        <Text style={{ fontSize: 12, color: '#3A5998', fontWeight: '600' }}>
          Contact support for payout
        </Text>
        <MaterialIcons name="chevron-right" size={14} color="#3A5998" style={{ marginLeft: 2 }} />
      </TouchableOpacity>
    );
  }

  if (!timerText) return null;

  return (
    <Text style={styles.payoutText}>{timerText}</Text>
  );
};

export default function HistoryScreen() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<UserSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Pending' | 'Paid' | 'Rejected'>('All');

  useEffect(() => {
    async function loadSubmissions() {
      if (!user) return;
      try {
        setLoading(true);
        const campaigns = await apiRequest('/campaigns');
        const userSubmissions = await apiRequest('/submissions');

        const categoryMap = new Map<string, string>();
        if (Array.isArray(campaigns)) {
          campaigns.forEach(c => {
            if (c.id && c.category) {
              categoryMap.set(c.id, c.category);
            }
          });
        }

        if (Array.isArray(userSubmissions)) {
          const mapped: UserSubmission[] = userSubmissions.map((s: any) => ({
            id: s.id,
            app_name: s.appName || 'Unknown App',
            app_id: s.appId || '',
            reward: Number(s.reward || 0),
            proof: s.proof || '',
            status: s.status || 'Pending',
            created_at: s.time || 'Just now',
            category: categoryMap.get(s.appId) || 'Surveys'
          }));
          setSubmissions(mapped);
        }
      } catch (error) {
        console.error('Failed to load submissions:', error);
      } finally {
        setLoading(false);
      }
    }
    loadSubmissions();
  }, [user]);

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

  const filteredSubmissions = submissions.filter((s) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Pending') return s.status === 'Pending';
    if (activeFilter === 'Paid') return s.status === 'Paid';
    if (activeFilter === 'Rejected') return s.status === 'Rejected';
    return true;
  });





  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logoText}>
          <Text style={{ color: '#3A5998' }}>EarnBy</Text>
          <Text style={{ color: '#EAA812' }}>Apps</Text>
          <Text style={{ color: '#3A5998' }}>↗</Text>
        </Text>
      </View>

      {/* Completed Tasks Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryInfo}>
          <Text style={styles.summaryLabel}>Total Tasks Submitted</Text>
          <Text style={styles.summaryCount}>{submissions.length}</Text>
        </View>
      </View>

      {/* Section Title */}
      <Text style={styles.sectionTitle}>Task Submission History</Text>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
        <TouchableOpacity
          style={[styles.filterButton, activeFilter === 'All' && styles.filterButtonActive]}
          onPress={() => setActiveFilter('All')}
        >
          <Text style={[styles.filterIcon, activeFilter === 'All' && styles.filterTextActive]}>📋</Text>
          <Text style={[styles.filterLabel, activeFilter === 'All' && styles.filterTextActive]}>All</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'Pending' && styles.filterButtonActive,
            { borderColor: '#EAA812' }
          ]}
          onPress={() => setActiveFilter('Pending')}
        >
          <Text style={[styles.filterIcon, { color: '#EAA812' }, activeFilter === 'Pending' && styles.filterTextActive]}>⏳</Text>
          <Text style={[styles.filterLabel, { color: '#EAA812' }, activeFilter === 'Pending' && styles.filterTextActive]}>Pending</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'Paid' && styles.filterButtonActive,
            { borderColor: '#2E7D32' }
          ]}
          onPress={() => setActiveFilter('Paid')}
        >
          <Text style={[styles.filterIcon, { color: '#2E7D32' }, activeFilter === 'Paid' && styles.filterTextActive]}>✔️</Text>
          <Text style={[styles.filterLabel, { color: '#2E7D32' }, activeFilter === 'Paid' && styles.filterTextActive]}>Paid</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'Rejected' && styles.filterButtonActive,
            { borderColor: '#D32F2F' }
          ]}
          onPress={() => setActiveFilter('Rejected')}
        >
          <Text style={[styles.filterIcon, { color: '#D32F2F' }, activeFilter === 'Rejected' && styles.filterTextActive]}>❌</Text>
          <Text style={[styles.filterLabel, { color: '#D32F2F' }, activeFilter === 'Rejected' && styles.filterTextActive]}>Rejected</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Transaction List */}
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginVertical: 32 }} />
      ) : filteredSubmissions.length === 0 ? (
        <Text style={styles.disabledText}>No submissions found matching this filter.</Text>
      ) : (
        <View style={styles.listContainer}>
          {filteredSubmissions.map((tx) => (
            <View key={tx.id} style={styles.transactionCard}>
              {/* Logo */}
              <View style={[styles.logoBox, styles.logoWhite]}>
                <Image
                  source={{ uri: getCategoryIcon(tx.category) }}
                  style={{ width: 32, height: 32, resizeMode: 'contain' }}
                />
              </View>

              {/* Middle Info */}
              <View style={styles.infoBox}>
                <Text style={styles.titleText}>{tx.app_name}</Text>
                {tx.status === 'Pending' && (
                  <CountdownTimer 
                    created_at={tx.created_at} 
                    status={tx.status} 
                    appName={tx.app_name}
                    userEmail={user || ''}
                  />
                )}
              </View>

              {/* Right side info (Status) */}
              <View style={styles.statusBox}>
                <View style={[
                  styles.statusBadge,
                  tx.status === 'Paid' && styles.statusBadgePaid,
                  tx.status === 'Rejected' && styles.statusBadgeRejected,
                  tx.status === 'Pending' && (isSubmissionOverdue(tx.created_at) ? styles.statusBadgeDelayed : styles.statusBadgePending)
                ]}>
                  <Text style={[
                    styles.statusText,
                    tx.status === 'Paid' && styles.statusTextPaid,
                    tx.status === 'Rejected' && styles.statusTextRejected,
                    tx.status === 'Pending' && (isSubmissionOverdue(tx.created_at) ? styles.statusTextDelayed : styles.statusTextPending)
                  ]}>
                    {tx.status === 'Pending' && isSubmissionOverdue(tx.created_at) ? 'Delayed' : tx.status}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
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
    marginBottom: 20,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  summaryCard: {
    backgroundColor: '#EBF2FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D0E2FF',
    padding: 24,
    marginBottom: 24,
  },
  summaryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  summaryCount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#000',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  filtersScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D0E2FF',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 10,
    height: 40,
  },
  filterButtonActive: {
    backgroundColor: '#3B5998',
    borderColor: '#3B5998',
  },
  filterIcon: {
    marginRight: 6,
    fontSize: 14,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  filterTextActive: {
    color: '#fff',
  },
  listContainer: {
    marginTop: 8,
  },
  transactionCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWhite: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  infoBox: {
    flex: 1,
    paddingHorizontal: 12,
  },
  titleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#888',
  },
  payoutText: {
    fontSize: 11,
    color: '#555',
    marginTop: 2,
    fontWeight: '500',
  },
  statusBox: {
    alignItems: 'flex-end',
  },
  typeBadge: {
    backgroundColor: '#ECEFF1',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 8,
  },
  typeBadgeText: {
    fontSize: 10,
    color: '#37474F',
    fontWeight: 'bold',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  statusBadgePaid: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  statusBadgePending: {
    backgroundColor: '#FFFDE7',
    borderColor: '#FFF59D',
  },
  statusBadgeDelayed: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FED7D7',
  },
  statusBadgeRejected: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FED7D7',
  },
  statusTextPaid: {
    color: '#2E7D32',
  },
  statusTextPending: {
    color: '#D4AF37',
  },
  statusTextDelayed: {
    color: '#E53E3E',
  },
  statusTextRejected: {
    color: '#E53E3E',
  },
  disabledText: {
    fontSize: 15,
    fontStyle: 'italic',
    color: '#888',
    textAlign: 'center',
    marginVertical: 32,
  },
});
