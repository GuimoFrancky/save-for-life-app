import AsyncStorage from '@react-native-async-storage/async-storage';
import database from '@react-native-firebase/database';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Linking,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width, height } = Dimensions.get('window');

// Responsive sizing functions
const scaleFont = (size) => {
  const baseWidth = 375;
  const scale = width / baseWidth;
  return Math.min(size * scale, size * 1.2);
};

const scaleSize = (size) => {
  const baseWidth = 375;
  const scale = width / baseWidth;
  return Math.min(size * scale, size * 1.2);
};

const responsiveVertical = (size) => {
  const baseHeight = 812;
  const scale = height / baseHeight;
  return size * Math.min(scale, 1.2);
};

const responsiveHorizontal = (size) => {
  const baseWidth = 375;
  const scale = width / baseWidth;
  return size * Math.min(scale, 1.2);
};

// WhatsApp configuration
const WHATSAPP_NUMBER = '237675422558';
const WHATSAPP_MESSAGE = 'Bonjour, j\'ai besoin d\'aide concernant mon compte Save For Life.';

const App = () => {
  const router = useRouter();
  
  // State for user data
  const [userData, setUserData] = useState({
    id: '',
    firstName: '',
    lastName: '',
    fullName: '',
    balance: 0,
    transactions: [], // Initialize as empty array
    notifications: 0,
    objective: '',
    duration: '',
    cityQuarter: '',
    activities: '',
    accountType: ''
  });
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(-100)).current;

  const [activeTab, setActiveTab] = useState('home');

  // Calculate progress percentage based on balance and objective
  const calculateProgress = () => {
    if (userData.objective && userData.balance) {
      const objectiveAmount = parseFloat(userData.objective) || 1000000;
      const percentage = (userData.balance / objectiveAmount) * 100;
      return Math.min(percentage, 100);
    }
    return 65;
  };

  // Load user data from AsyncStorage and Firebase
  const loadUserData = async () => {
    try {
      const userId = await AsyncStorage.getItem('currentUserId');
      const storedUser = await AsyncStorage.getItem('currentUser');
      
      if (userId && storedUser) {
        const user = JSON.parse(storedUser);
        
        // Get fresh data from Firebase
        const userRef = database().ref(`/register/${userId}`);
        const snapshot = await userRef.once('value');
        const freshUserData = snapshot.val();
        
        if (freshUserData) {
          const updatedUser = {
            id: userId,
            firstName: freshUserData.firstName || user.firstName || '',
            lastName: freshUserData.lastName || user.lastName || '',
            fullName: `${freshUserData.firstName || user.firstName || ''} ${freshUserData.lastName || user.lastName || ''}`.trim() || 'Utilisateur',
            balance: freshUserData.balance || 0,
            objective: freshUserData.objective || user.objective || '',
            duration: freshUserData.duration || user.duration || '',
            cityQuarter: freshUserData.cityQuarter || user.cityQuarter || '',
            activities: freshUserData.activities || user.activities || '',
            accountType: freshUserData.accountType || user.accountType || 'standard',
            contact: freshUserData.contact || user.contact || '',
            transactions: userData.transactions || [] // Keep existing transactions or empty array
          };
          
          setUserData(updatedUser);
          await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
        } else {
          setUserData({
            ...user,
            id: userId,
            fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Utilisateur',
            transactions: userData.transactions || []
          });
        }
        
        // Load user transactions
        await loadUserTransactions(userId);
      } else {
        Alert.alert(
          'Session expirée',
          'Veuillez vous reconnecter',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/auth/signIn')
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load user transactions from Firebase
  const loadUserTransactions = async (userId) => {
    try {
      const depositsRef = database().ref('/deposits');
      const withdrawalsRef = database().ref('/withdrawals');
      
      const [depositsSnapshot, withdrawalsSnapshot] = await Promise.all([
        depositsRef.orderByChild('userId').equalTo(userId).once('value'),
        withdrawalsRef.orderByChild('userId').equalTo(userId).once('value')
      ]);
      
      const deposits = depositsSnapshot.val();
      const withdrawals = withdrawalsSnapshot.val();
      
      let transactions = [];
      
      // Format deposits
      if (deposits) {
        Object.keys(deposits).forEach(key => {
          transactions.push({
            id: key,
            type: 'deposit',
            amount: deposits[key].amount || 0,
            date: deposits[key].dateTime || deposits[key].date || new Date().toISOString(),
            proof: deposits[key].proofImage || 'Reçu',
            status: deposits[key].status || 'completed'
          });
        });
      }
      
      // Format withdrawals
      if (withdrawals) {
        Object.keys(withdrawals).forEach(key => {
          transactions.push({
            id: key,
            type: 'withdrawal',
            amount: withdrawals[key].amount || 0,
            date: withdrawals[key].date || withdrawals[key].dateTime || new Date().toISOString(),
            proof: 'Retrait',
            status: withdrawals[key].status || 'completed'
          });
        });
      }
      
      // Sort by date (most recent first)
      transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      // Update user data with transactions (ensure it's always an array)
      setUserData(prev => ({ 
        ...prev, 
        transactions: Array.isArray(transactions) ? transactions.slice(0, 4) : [] 
      }));
      
      // Count pending notifications
      const pendingCount = [
        ...(deposits ? Object.values(deposits) : []), 
        ...(withdrawals ? Object.values(withdrawals) : [])
      ].filter(t => t && t.status === 'pending').length;
      
      setUserData(prev => ({ ...prev, notifications: pendingCount }));
      
    } catch (error) {
      console.error('Error loading transactions:', error);
      // Ensure transactions is at least an empty array on error
      setUserData(prev => ({ ...prev, transactions: [] }));
    }
  };

  // Refresh data on pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadUserData();

    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(headerAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Set up real-time listener for user data updates
    const setupListeners = async () => {
      const userId = await AsyncStorage.getItem('currentUserId');
      if (userId) {
        const userRef = database().ref(`/register/${userId}`);
        userRef.on('value', (snapshot) => {
          const data = snapshot.val();
          if (data) {
            setUserData(prev => ({
              ...prev,
              balance: data.balance || prev.balance || 0,
              objective: data.objective || prev.objective || '',
            }));
          }
        });
      }
    };

    setupListeners();

    // Cleanup listeners
    return () => {
      database().ref().off();
    };
  }, []);

  // Update progress bar animation when balance changes
  useEffect(() => {
    const progressPercentage = calculateProgress() / 100;
    
    Animated.timing(progressAnim, {
      toValue: progressPercentage,
      duration: 1000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [userData.balance, userData.objective]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const handleNavigation = (route, tabName) => {
    setActiveTab(tabName);
    router.push(route);
  };

  const openWhatsApp = () => {
    const cleanNumber = WHATSAPP_NUMBER.replace(/\D/g, '');
    const encodedMessage = encodeURIComponent(WHATSAPP_MESSAGE);
    
    const whatsappUrl = `whatsapp://send?phone=${cleanNumber}&text=${encodedMessage}`;
    const webWhatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;

    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(whatsappUrl);
        } else {
          return Linking.openURL(webWhatsappUrl);
        }
      })
      .catch((err) => {
        console.error('Error opening WhatsApp:', err);
        Alert.alert(
          'Erreur',
          'Impossible d\'ouvrir WhatsApp. Veuillez vérifier que l\'application est installée.',
          [{ text: 'OK' }]
        );
      });
  };

  // Format currency
  const formatCurrency = (amount) => {
    const numAmount = Number(amount) || 0;
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numAmount).replace('XAF', 'FCFA');
  };

  // Format date
  const formatDateTime = (dateString) => {
    if (!dateString) return 'Date inconnue';
    try {
      const date = new Date(dateString);
      return date.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  // Get last deposit amount
  const getLastDeposit = () => {
    const transactions = userData.transactions || [];
    const deposits = transactions.filter(t => t && t.type === 'deposit');
    return deposits.length > 0 ? deposits[0].amount || 0 : 0;
  };

  // Get last withdrawal amount
  const getLastWithdrawal = () => {
    const transactions = userData.transactions || [];
    const withdrawals = transactions.filter(t => t && t.type === 'withdrawal');
    return withdrawals.length > 0 ? withdrawals[0].amount || 0 : 0;
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          onPress: async () => {
            await AsyncStorage.removeItem('currentUserId');
            await AsyncStorage.removeItem('currentUser');
            router.replace('/auth/signIn');
          }
        }
      ]
    );
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#022982" />
      <SafeAreaView style={styles.container}>
        
        {/* Beautiful Animated Header */}
        <Animated.View 
          style={[
            styles.header,
            {
              transform: [{ translateY: headerAnim }],
              opacity: fadeAnim,
            }
          ]}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.headerLeft}>
              <Image 
                source={require('../../assets/images/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
              <View style={styles.welcomeContainer}>
                <Text style={styles.greetingText}>Bonjour 👋</Text>
                <Text style={styles.userName}>
                  {loading ? 'Chargement...' : (userData.fullName || userData.firstName || 'Utilisateur')}
                </Text>
                {userData.accountType && (
                  <Text style={styles.accountType}>{userData.accountType}</Text>
                )}
              </View>
            </View>
            
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.notificationButton}
                onPress={() => router.push('/Client/home')}
              >
                <Icon name="notifications-none" size={scaleSize(24)} color="#fff" />
                {(userData.notifications || 0) > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.badgeText}>{userData.notifications}</Text>
                  </View>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.profileButton}
                onPress={() => router.push('/Client/profile')}
              >
                <Icon name="account-circle" size={scaleSize(40)} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {userData.cityQuarter && (
            <View style={styles.locationContainer}>
              <Icon name="location-on" size={16} color="#fff" />
              <Text style={styles.locationText}>{userData.cityQuarter}</Text>
            </View>
          )}
        </Animated.View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#022982']}
              tintColor="#022982"
            />
          }
        >
          {/* Balance Card with Animation */}
          <Animated.View 
            style={[
              styles.balanceCard,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }]
              }
            ]}
          >
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardTitle}>Solde Total</Text>
                <Text style={styles.balanceAmount}>
                  {loading ? '...' : formatCurrency(userData.balance || 0)}
                </Text>
              </View>
              <View style={styles.cardBadge}>
                <Text style={styles.cardBadgeText}>{userData.accountType || 'Principal'}</Text>
              </View>
            </View>

            {/* Transaction Buttons */}
            <View style={styles.transactionRow}>
              <TouchableOpacity 
                style={[styles.transactionItem, styles.depositItem]}
                onPress={() => router.push('/Client/deposite')}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#4CAF50' }]}>
                  <Icon name="arrow-downward" size={20} color="#fff" />
                </View>
                <View style={styles.transactionTextContainer}>
                  <Text style={styles.transactionLabel}>Dépôt</Text>
                  <Text style={styles.transactionAmount}>
                    +{formatCurrency(getLastDeposit())}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.transactionItem, styles.withdrawItem]}
                onPress={() => router.push('/Client/withdraw')}
              >
                <View style={[styles.iconContainer, { backgroundColor: '#F44336' }]}>
                  <Icon name="arrow-upward" size={20} color="#fff" />
                </View>
                <View style={styles.transactionTextContainer}>
                  <Text style={styles.transactionLabel}>Retrait</Text>
                  <Text style={styles.transactionAmount}>
                    -{formatCurrency(getLastWithdrawal())}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  Objectif: {userData.objective ? formatCurrency(parseFloat(userData.objective) || 0) : 'Mensuel'}
                </Text>
                <Text style={styles.progressPercentage}>
                  {Math.round(calculateProgress())}%
                </Text>
              </View>
              <View style={styles.progressBarContainer}>
                <Animated.View 
                  style={[
                    styles.progressFill,
                    { width: progressWidth }
                  ]} 
                />
              </View>
            </View>

            {/* Contact Button */}
            <TouchableOpacity 
              style={styles.contactButton}
              onPress={openWhatsApp}
              activeOpacity={0.7}
            >
              <Icon name="headset-mic" size={20} color="#007AFF" />
              <Text style={styles.contactText}>Support client</Text>
              <Icon name="chevron-right" size={20} color="#007AFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Quick Info Cards */}
          {userData.activities && (
            <View style={styles.quickInfoContainer}>
              <View style={styles.infoCard}>
                <Icon name="work" size={20} color="#022982" />
                <Text style={styles.infoCardText}>{userData.activities}</Text>
              </View>
              {userData.duration && (
                <View style={styles.infoCard}>
                  <Icon name="schedule" size={20} color="#022982" />
                  <Text style={styles.infoCardText}>{userData.duration}</Text>
                </View>
              )}
            </View>
          )}

          {/* Transactions Table */}
          <View style={styles.tableSection}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableTitle}>Dernières transactions</Text>
              <TouchableOpacity onPress={() => router.push('/Client/transactions')}>
                <Text style={styles.viewAllText}>Voir tout</Text>
              </TouchableOpacity>
            </View>
            
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.headerCell, styles.idCell]}>ID</Text>
              <Text style={[styles.headerCell, styles.dateCell]}>Date & Heure</Text>
              <Text style={[styles.headerCell, styles.amountCell]}>Montant</Text>
              <Text style={[styles.headerCell, styles.proofCell]}>Reçu</Text>
            </View>

            {/* Table Rows */}
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Chargement des transactions...</Text>
              </View>
            ) : userData.transactions && userData.transactions.length > 0 ? (
              userData.transactions.slice(0, 4).map((item, index) => (
                <Animated.View 
                  key={item?.id || index.toString()} 
                  style={[
                    styles.tableRow,
                    {
                      opacity: fadeAnim,
                      transform: [{
                        translateY: fadeAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0]
                        })
                      }]
                    }
                  ]}
                >
                  <Text style={[styles.rowCell, styles.idCell]}>
                    {item?.id ? item.id.substring(0, 4) : `T00${index + 1}`}
                  </Text>
                  <Text style={[styles.rowCell, styles.dateCell]}>
                    {formatDateTime(item?.date)}
                  </Text>
                  <Text style={[
                    styles.rowCell, 
                    styles.amountCell,
                    { color: item?.type === 'deposit' ? '#4CAF50' : '#F44336' }
                  ]}>
                    {item?.type === 'deposit' ? '+' : '-'}{formatCurrency(item?.amount || 0)}
                  </Text>
                  <TouchableOpacity 
                    style={[styles.rowCell, styles.proofCell]}
                    onPress={() => {
                      if (item?.type === 'deposit' && item?.id) {
                        router.push({
                          pathname: '/Client/receipt',
                          params: { transactionId: item.id }
                        });
                      }
                    }}
                  >
                    <Text style={styles.proofLink}>
                      {item?.type === 'deposit' ? 'Voir reçu' : 'Retrait'}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Aucune transaction récente</Text>
              </View>
            )}
          </View>

          

          {/* Bottom spacer for navigation */}
          <View style={{ height: responsiveVertical(100) }} />
        </ScrollView>

        {/* Bottom Navigation */}
        <Animated.View style={[styles.bottomNav, { opacity: fadeAnim }]}>
          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'formation' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/formation', 'formation')}
          >
            <Icon 
              name="school" 
              size={scaleSize(22)} 
              color={activeTab === 'formation' ? '#022982' : '#666'} 
            />
            <Text style={[styles.navLabel, activeTab === 'formation' && styles.activeNavLabel]}>
              Formation
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.centralNavItem} 
            onPress={() => handleNavigation('/Client/home', 'home')}
          >
            <View style={styles.centralButton}>
              <Icon name="home" size={scaleSize(22)} color="#fff" />
            </View>
            <Text style={[styles.navLabel, activeTab === 'home' && styles.activeNavLabel]}>
              Accueil
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'about' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/about', 'about')}
          >
            <Icon 
              name="info" 
              size={scaleSize(22)} 
              color={activeTab === 'about' ? '#022982' : '#666'} 
            />
            <Text style={[styles.navLabel, activeTab === 'about' && styles.activeNavLabel]}>
              About
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#022982',
    paddingTop: responsiveVertical(Platform.OS === 'android' ? 40 : 10),
    paddingBottom: responsiveVertical(15),
    paddingHorizontal: responsiveHorizontal(20),
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#022982',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: responsiveHorizontal(12),
  },
  logo: {
    width: scaleSize(50),
    height: scaleSize(50),
    borderRadius: scaleSize(12),
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  welcomeContainer: {
    justifyContent: 'center',
  },
  greetingText: {
    fontSize: scaleFont(14),
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 2,
  },
  userName: {
    fontSize: scaleFont(18),
    fontWeight: 'bold',
    color: '#fff',
  },
  accountType: {
    fontSize: scaleFont(10),
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveVertical(8),
    gap: 4,
  },
  locationText: {
    color: '#fff',
    fontSize: scaleFont(12),
    opacity: 0.8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: responsiveHorizontal(15),
  },
  notificationButton: {
    position: 'relative',
    padding: responsiveHorizontal(5),
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ff0000',
    borderRadius: 10,
    minWidth: scaleSize(18),
    height: scaleSize(18),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#022982',
  },
  badgeText: {
    color: '#fff',
    fontSize: scaleFont(10),
    fontWeight: 'bold',
  },
  profileButton: {
    padding: responsiveHorizontal(5),
  },
  scrollContent: {
    paddingHorizontal: responsiveHorizontal(20),
    paddingTop: responsiveVertical(20),
    paddingBottom: responsiveVertical(20),
  },
  balanceCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: responsiveHorizontal(20),
    marginBottom: responsiveVertical(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(15),
  },
  cardTitle: {
    fontSize: scaleFont(14),
    color: '#666',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: scaleFont(28),
    fontWeight: 'bold',
    color: '#333',
  },
  cardBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: responsiveHorizontal(10),
    paddingVertical: responsiveVertical(4),
    borderRadius: 20,
  },
  cardBadgeText: {
    color: '#022982',
    fontSize: scaleFont(12),
    fontWeight: '500',
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: responsiveVertical(20),
    gap: responsiveHorizontal(12),
  },
  transactionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: responsiveHorizontal(12),
    borderRadius: 16,
    gap: responsiveHorizontal(12),
  },
  depositItem: {
    backgroundColor: '#022982',
  },
  withdrawItem: {
    backgroundColor: '#ff0000',
  },
  iconContainer: {
    width: scaleSize(40),
    height: scaleSize(40),
    borderRadius: scaleSize(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionTextContainer: {
    flex: 1,
  },
  transactionLabel: {
    fontSize: scaleFont(12),
    color: '#fff',
    marginBottom: 2,
  },
  transactionAmount: {
    fontSize: scaleFont(14),
    fontWeight: 'bold',
    color: '#ffff00',
  },
  progressSection: {
    marginBottom: responsiveVertical(20),
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(8),
  },
  progressLabel: {
    fontSize: scaleFont(14),
    color: '#666',
  },
  progressPercentage: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#022982',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#ffff00',
    borderRadius: 4,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8f9fa',
    paddingVertical: responsiveVertical(12),
    paddingHorizontal: responsiveHorizontal(16),
    borderRadius: 16,
  },
  contactText: {
    flex: 1,
    fontSize: scaleFont(14),
    color: '#022982',
    fontWeight: '500',
    marginLeft: responsiveHorizontal(8),
  },
  quickInfoContainer: {
    flexDirection: 'row',
    gap: responsiveHorizontal(10),
    marginBottom: responsiveVertical(20),
  },
  infoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: responsiveHorizontal(12),
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoCardText: {
    fontSize: scaleFont(12),
    color: '#333',
    flex: 1,
  },
  tableSection: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: responsiveHorizontal(16),
    marginBottom: responsiveVertical(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(15),
  },
  tableTitle: {
    fontSize: scaleFont(16),
    fontWeight: 'bold',
    color: '#333',
  },
  viewAllText: {
    fontSize: scaleFont(12),
    color: '#022982',
    fontWeight: '500',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    paddingVertical: responsiveVertical(10),
    paddingHorizontal: responsiveHorizontal(8),
    borderRadius: 8,
    marginBottom: responsiveVertical(8),
  },
  headerCell: {
    fontSize: scaleFont(11),
    fontWeight: 'bold',
    color: '#666',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: responsiveVertical(10),
    paddingHorizontal: responsiveHorizontal(8),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  rowCell: {
    fontSize: scaleFont(11),
    color: '#666',
  },
  idCell: {
    width: '15%',
  },
  dateCell: {
    width: '35%',
  },
  amountCell: {
    width: '20%',
    fontWeight: '500',
  },
  proofCell: {
    width: '30%',
  },
  proofLink: {
    color: '#022982',
    textDecorationLine: 'underline',
  },
  loadingContainer: {
    paddingVertical: responsiveVertical(20),
    alignItems: 'center',
  },
  loadingText: {
    fontSize: scaleFont(14),
    color: '#666',
  },
  emptyContainer: {
    paddingVertical: responsiveVertical(20),
    alignItems: 'center',
  },
  emptyText: {
    fontSize: scaleFont(14),
    color: '#999',
    fontStyle: 'italic',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: responsiveHorizontal(15),
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#F44336',
    marginBottom: responsiveVertical(20),
  },
  logoutText: {
    fontSize: scaleFont(14),
    color: '#F44336',
    fontWeight: '500',
  },
  bottomNav: {
    position: 'absolute',
    bottom: responsiveVertical(15),
    left: responsiveHorizontal(20),
    right: responsiveHorizontal(20),
    backgroundColor: '#fff',
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: responsiveVertical(8),
    paddingHorizontal: responsiveHorizontal(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: responsiveVertical(4),
    flex: 1,
  },
  activeNavItem: {
    backgroundColor: 'rgba(2,41,130,0.1)',
    borderRadius: 20,
    paddingVertical: responsiveVertical(6),
  },
  centralNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: responsiveVertical(-20),
  },
  centralButton: {
    width: scaleSize(56),
    height: scaleSize(56),
    borderRadius: scaleSize(28),
    backgroundColor: '#022982',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#022982',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#fff',
  },
  navLabel: {
    fontSize: scaleFont(10),
    color: '#666',
    marginTop: responsiveVertical(2),
  },
  activeNavLabel: {
    color: '#022982',
    fontWeight: '600',
  },
});

export default App;