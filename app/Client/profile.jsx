import AsyncStorage from '@react-native-async-storage/async-storage';
import database from '@react-native-firebase/database';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Image,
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

const ProfilePage = () => {
  const router = useRouter();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const headerAnim = useRef(new Animated.Value(-100)).current;
  
  // Card animations
  const cardAnimations = useRef([]);
  if (cardAnimations.current.length === 0) {
    cardAnimations.current = [...Array(8)].map(() => new Animated.Value(0));
  }

  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // State for user data
  const [userData, setUserData] = useState({
    id: '',
    firstName: '',
    lastName: '',
    fullName: '',
    email: '',
    phone: '',
    balance: 0,
    transactions: [],
    notifications: 0,
    objective: '',
    duration: '',
    cityQuarter: '',
    activities: '',
    accountType: '',
    registrationDate: '',
    totalDeposits: 0,
    totalWithdrawals: 0,
    pendingRequests: 0
  });

  const handleNavigation = (route, tabName) => {
    setActiveTab(tabName);
    router.push(route);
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
          // Calculate statistics
          const totalDeposits = await calculateTotalDeposits(userId);
          const totalWithdrawals = await calculateTotalWithdrawals(userId);
          const pendingRequests = await calculatePendingRequests(userId);
          
          const updatedUser = {
            id: userId,
            firstName: freshUserData.firstName || user.firstName || '',
            lastName: freshUserData.lastName || user.lastName || '',
            fullName: `${freshUserData.firstName || user.firstName || ''} ${freshUserData.lastName || user.lastName || ''}`.trim() || 'Utilisateur',
            email: freshUserData.email || user.email || 'non renseigné',
            phone: freshUserData.contact || user.phone || 'non renseigné',
            balance: freshUserData.balance || 0,
            objective: freshUserData.objective || user.objective || 'non défini',
            duration: freshUserData.duration || user.duration || 'non défini',
            cityQuarter: freshUserData.cityQuarter || user.cityQuarter || 'non renseigné',
            activities: freshUserData.activities || user.activities || 'non renseigné',
            accountType: freshUserData.accountType || user.accountType || 'standard',
            registrationDate: freshUserData.registrationDate || user.registrationDate || new Date().toISOString().split('T')[0],
            transactions: userData.transactions || [],
            notifications: userData.notifications || 0,
            totalDeposits: totalDeposits,
            totalWithdrawals: totalWithdrawals,
            pendingRequests: pendingRequests
          };
          
          setUserData(updatedUser);
          await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
        } else {
          setUserData({
            ...user,
            id: userId,
            fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Utilisateur',
          });
        }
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

  // Calculate total deposits
  const calculateTotalDeposits = async (userId) => {
    try {
      const depositsRef = database().ref('/deposits');
      const snapshot = await depositsRef.orderByChild('userId').equalTo(userId).once('value');
      const data = snapshot.val();
      if (data) {
        return Object.values(data).reduce((sum, d) => sum + (d.amount || 0), 0);
      }
      return 0;
    } catch (error) {
      console.error('Error calculating deposits:', error);
      return 0;
    }
  };

  // Calculate total withdrawals
  const calculateTotalWithdrawals = async (userId) => {
    try {
      const withdrawalsRef = database().ref('/withdrawals');
      const snapshot = await withdrawalsRef.orderByChild('userId').equalTo(userId).once('value');
      const data = snapshot.val();
      if (data) {
        return Object.values(data).reduce((sum, w) => sum + (w.amount || 0), 0);
      }
      return 0;
    } catch (error) {
      console.error('Error calculating withdrawals:', error);
      return 0;
    }
  };

  // Calculate pending requests
  const calculatePendingRequests = async (userId) => {
    try {
      const depositsRef = database().ref('/deposits');
      const withdrawalsRef = database().ref('/withdrawals');
      
      const [depositsSnap, withdrawalsSnap] = await Promise.all([
        depositsRef.orderByChild('userId').equalTo(userId).once('value'),
        withdrawalsRef.orderByChild('userId').equalTo(userId).once('value')
      ]);
      
      const deposits = depositsSnap.val();
      const withdrawals = withdrawalsSnap.val();
      
      let pending = 0;
      
      if (deposits) {
        pending += Object.values(deposits).filter(d => d.status === 'pending').length;
      }
      if (withdrawals) {
        pending += Object.values(withdrawals).filter(w => w.status === 'pending').length;
      }
      
      return pending;
    } catch (error) {
      console.error('Error calculating pending:', error);
      return 0;
    }
  };

  // Refresh data on pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  }, []);

  // Handle logout
  const handleLogout = async () => {
    setShowLogoutModal(false);
    await AsyncStorage.removeItem('currentUserId');
    await AsyncStorage.removeItem('currentUser');
    router.replace('/auth/signIn');
  };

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

    // Staggered card animations
    Animated.stagger(100, cardAnimations.current.map(anim => 
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    )).start();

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
              firstName: data.firstName || prev.firstName,
              lastName: data.lastName || prev.lastName,
              fullName: `${data.firstName || prev.firstName || ''} ${data.lastName || prev.lastName || ''}`.trim() || 'Utilisateur',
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

  // Format currency
  const formatCurrency = (amount) => {
    const numAmount = Number(amount) || 0;
    return numAmount.toLocaleString('fr-FR') + ' FCFA';
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'Date non disponible';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  // Get initial for avatar
  const getInitials = () => {
    if (userData.firstName && userData.lastName) {
      return `${userData.firstName.charAt(0)}${userData.lastName.charAt(0)}`.toUpperCase();
    } else if (userData.firstName) {
      return userData.firstName.charAt(0).toUpperCase();
    } else {
      return 'U';
    }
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
                <Text style={styles.greetingText}>Mon Profil</Text>
                <Text style={styles.userName}>
                  {loading ? 'Chargement...' : userData.fullName}
                </Text>
              </View>
            </View>
            
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.notificationButton}
                onPress={() => router.push('/Client/notifications')}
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
                onPress={() => router.push('/Client/home')}
              >
                <Icon name="home" size={scaleSize(24)} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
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
          {/* Profile Header with Avatar */}
          <Animated.View 
            style={[
              styles.profileHeader,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }]
              }
            ]}
          >
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials()}</Text>
              </View>
              <View style={styles.accountTypeBadge}>
                <Text style={styles.accountTypeText}>{userData.accountType}</Text>
              </View>
            </View>
            <Text style={styles.profileName}>{userData.fullName}</Text>
            <Text style={styles.profileMemberSince}>Membre depuis {formatDate(userData.registrationDate)}</Text>
          </Animated.View>

          {/* Statistics Cards */}
          <View style={styles.statsContainer}>
            <Animated.View 
              style={[
                styles.statCard,
                {
                  opacity: cardAnimations.current[0],
                  transform: [{
                    translateY: cardAnimations.current[0]?.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0]
                    }) || 0
                  }]
                }
              ]}
            >
              <Icon name="account-balance-wallet" size={scaleSize(30)} color="#022982" />
              <Text style={styles.statValue}>{formatCurrency(userData.balance)}</Text>
              <Text style={styles.statLabel}>Solde actuel</Text>
            </Animated.View>

            <Animated.View 
              style={[
                styles.statCard,
                {
                  opacity: cardAnimations.current[1],
                  transform: [{
                    translateY: cardAnimations.current[1]?.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0]
                    }) || 0
                  }]
                }
              ]}
            >
              <Icon name="trending-up" size={scaleSize(30)} color="#4CAF50" />
              <Text style={styles.statValue}>{formatCurrency(userData.totalDeposits)}</Text>
              <Text style={styles.statLabel}>Total dépôts</Text>
            </Animated.View>

            <Animated.View 
              style={[
                styles.statCard,
                {
                  opacity: cardAnimations.current[2],
                  transform: [{
                    translateY: cardAnimations.current[2]?.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0]
                    }) || 0
                  }]
                }
              ]}
            >
              <Icon name="trending-down" size={scaleSize(30)} color="#F44336" />
              <Text style={styles.statValue}>{formatCurrency(userData.totalWithdrawals)}</Text>
              <Text style={styles.statLabel}>Total retraits</Text>
            </Animated.View>

            <Animated.View 
              style={[
                styles.statCard,
                {
                  opacity: cardAnimations.current[3],
                  transform: [{
                    translateY: cardAnimations.current[3]?.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0]
                    }) || 0
                  }]
                }
              ]}
            >
              <Icon name="pending-actions" size={scaleSize(30)} color="#FF9800" />
              <Text style={styles.statValue}>{userData.pendingRequests}</Text>
              <Text style={styles.statLabel}>En attente</Text>
            </Animated.View>
          </View>

          {/* Personal Information Section */}
          <Animated.View 
            style={[
              styles.section,
              {
                opacity: cardAnimations.current[4],
                transform: [{
                  translateY: cardAnimations.current[4]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0
                }]
              }
            ]}
          >
            <Text style={styles.sectionTitle}>Informations Personnelles</Text>
            
            <View style={styles.infoRow}>
              <Icon name="person" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Nom complet</Text>
                <Text style={styles.infoValue}>{userData.fullName}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="email" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{userData.email}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="phone" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Téléphone</Text>
                <Text style={styles.infoValue}>{userData.phone}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="location-on" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Quartier / Ville</Text>
                <Text style={styles.infoValue}>{userData.cityQuarter}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Account Information Section */}
          <Animated.View 
            style={[
              styles.section,
              {
                opacity: cardAnimations.current[5],
                transform: [{
                  translateY: cardAnimations.current[5]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0
                }]
              }
            ]}
          >
            <Text style={styles.sectionTitle}>Informations du Compte</Text>
            
            <View style={styles.infoRow}>
              <Icon name="flag" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Objectif</Text>
                <Text style={styles.infoValue}>{userData.objective}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="schedule" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Durée</Text>
                <Text style={styles.infoValue}>{userData.duration}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="work" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Activités</Text>
                <Text style={styles.infoValue}>{userData.activities}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Icon name="badge" size={20} color="#022982" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Type de compte</Text>
                <Text style={styles.infoValue}>{userData.accountType}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Quick Actions */}
          <Animated.View 
            style={[
              styles.actionsSection,
              {
                opacity: cardAnimations.current[6],
                transform: [{
                  translateY: cardAnimations.current[6]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0
                }]
              }
            ]}
          >
            <Text style={styles.sectionTitle}>Actions rapides</Text>
            
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => router.push('/Client/deposite')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#4CAF50' }]}>
                  <Icon name="arrow-downward" size={24} color="#fff" />
                </View>
                <Text style={styles.actionButtonText}>Dépôt</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => router.push('/Client/withdraw')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#F44336' }]}>
                  <Icon name="arrow-upward" size={24} color="#fff" />
                </View>
                <Text style={styles.actionButtonText}>Retrait</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => router.push('/Client/home')}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#022982' }]}>
                  <Icon name="history" size={24} color="#fff" />
                </View>
                <Text style={styles.actionButtonText}>Historique</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Logout Button
          <Animated.View 
            style={[
              {
                opacity: cardAnimations.current[7],
                transform: [{
                  translateY: cardAnimations.current[7]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0
                }]
              }
            ]}
          >
            <TouchableOpacity 
              style={styles.logoutButton}
              onPress={() => setShowLogoutModal(true)}
            >
              <Icon name="logout" size={24} color="#F44336" />
              <Text style={styles.logoutButtonText}>Se déconnecter</Text>
            </TouchableOpacity>
          </Animated.View> */}

          {/* Bottom spacer for navigation */}
          <View style={{ height: responsiveVertical(100) }} />
        </ScrollView>

        {/* Logout Confirmation Modal */}
        {/* <Modal
          visible={showLogoutModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowLogoutModal(false)}
        >
          <View style={styles.modalOverlay}>
            <Animated.View 
              style={[
                styles.modalContent,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }]
                }
              ]}
            >
              <View style={styles.modalIcon}>
                <Icon name="logout" size={50} color="#F44336" />
              </View>
              <Text style={styles.modalTitle}>Déconnexion</Text>
              <Text style={styles.modalText}>Êtes-vous sûr de vouloir vous déconnecter ?</Text>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.modalCancelButton]}
                  onPress={() => setShowLogoutModal(false)}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.modalButton, styles.modalConfirmButton]}
                  onPress={handleLogout}
                >
                  <Text style={styles.modalConfirmText}>Déconnecter</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
        </Modal> */}

        {/* Bottom Navigation */}
        <Animated.View style={[styles.bottomNav, { opacity: fadeAnim }]}>
          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'formation' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/formation', 'formation')}
          >
            <Icon 
              name="school" 
              size={scaleSize(22)} 
              color={activeTab === 'formation' ? '#fff' : '#022982'} 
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
            style={[styles.navItem, activeTab === 'profile' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/profile', 'profile')}
          >
            <Icon 
              name="person" 
              size={scaleSize(22)} 
              color={activeTab === 'profile' ? '#fff' : '#022982'} 
            />
            <Text style={[styles.navLabel, activeTab === 'profile' && styles.activeNavLabel]}>
              Profil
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
    backgroundColor: '#f5f5f5',
  },
  // Header Styles
  header: {
    backgroundColor: '#022982',
    paddingTop: responsiveVertical(Platform.OS === 'android' ? 40 : 10),
    paddingBottom: responsiveVertical(20),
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
  // Profile Header
  profileHeader: {
    alignItems: 'center',
    marginBottom: responsiveVertical(25),
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: responsiveVertical(10),
  },
  avatar: {
    width: scaleSize(100),
    height: scaleSize(100),
    borderRadius: scaleSize(50),
    backgroundColor: '#022982',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarText: {
    fontSize: scaleFont(40),
    fontWeight: 'bold',
    color: '#fff',
  },
  accountTypeBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#ffff00',
    paddingHorizontal: responsiveHorizontal(10),
    paddingVertical: responsiveVertical(4),
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#fff',
  },
  accountTypeText: {
    fontSize: scaleFont(10),
    fontWeight: 'bold',
    color: '#022982',
  },
  profileName: {
    fontSize: scaleFont(24),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(5),
  },
  profileMemberSince: {
    fontSize: scaleFont(12),
    color: '#666',
  },
  // Statistics Cards
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: responsiveVertical(20),
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(15),
    alignItems: 'center',
    marginBottom: responsiveVertical(10),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statValue: {
    fontSize: scaleFont(16),
    fontWeight: 'bold',
    color: '#333',
    marginTop: responsiveVertical(8),
    marginBottom: responsiveVertical(4),
    textAlign: 'center',
  },
  statLabel: {
    fontSize: scaleFont(11),
    color: '#666',
    textAlign: 'center',
  },
  // Sections
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(20),
    marginBottom: responsiveVertical(15),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: scaleFont(18),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(15),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveVertical(12),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoContent: {
    flex: 1,
    marginLeft: responsiveHorizontal(15),
  },
  infoLabel: {
    fontSize: scaleFont(12),
    color: '#666',
    marginBottom: responsiveVertical(2),
  },
  infoValue: {
    fontSize: scaleFont(14),
    color: '#333',
    fontWeight: '500',
  },
  // Actions
  actionsSection: {
    marginBottom: responsiveVertical(20),
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    alignItems: 'center',
  },
  actionIcon: {
    width: scaleSize(50),
    height: scaleSize(50),
    borderRadius: scaleSize(25),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: responsiveVertical(8),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  actionButtonText: {
    fontSize: scaleFont(12),
    color: '#333',
  },
  // Logout Button
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: responsiveVertical(15),
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#F44336',
    marginBottom: responsiveVertical(20),
    gap: 10,
  },
  logoutButtonText: {
    fontSize: scaleFont(16),
    color: '#F44336',
    fontWeight: '600',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.8,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: responsiveHorizontal(20),
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalIcon: {
    marginBottom: responsiveVertical(15),
  },
  modalTitle: {
    fontSize: scaleFont(20),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(10),
  },
  modalText: {
    fontSize: scaleFont(14),
    color: '#666',
    textAlign: 'center',
    marginBottom: responsiveVertical(20),
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: responsiveVertical(12),
    borderRadius: 25,
    alignItems: 'center',
  },
  modalCancelButton: {
    backgroundColor: '#f5f5f5',
  },
  modalConfirmButton: {
    backgroundColor: '#F44336',
  },
  modalCancelText: {
    fontSize: scaleFont(14),
    color: '#666',
    fontWeight: '500',
  },
  modalConfirmText: {
    fontSize: scaleFont(14),
    color: '#fff',
    fontWeight: '500',
  },
  // Bottom Navigation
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
    borderRadius: 20,
  },
  activeNavItem: {
    backgroundColor: '#022982',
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

export default ProfilePage;