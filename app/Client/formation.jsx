import AsyncStorage from '@react-native-async-storage/async-storage';
import database from '@react-native-firebase/database';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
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

const App = () => {
  const router = useRouter();

  const handleNavigation = (route, tabName) => {
    setActiveTab(tabName);
    router.push(route);
  };

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(-100)).current;

  const [activeTab, setActiveTab] = useState('formation');
  const [notifications, setNotifications] = useState(0);

  // State for formations data
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFormation, setSelectedFormation] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // State for user data
  const [userData, setUserData] = useState({
    id: '',
    firstName: '',
    lastName: '',
    fullName: '',
    balance: 0,
    transactions: [],
    notifications: 0,
    objective: '',
    duration: '',
    cityQuarter: '',
    activities: '',
    accountType: ''
  });

  useEffect(() => {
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

    // Load data
    loadUserData();
    loadFormations();
  }, []);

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
            notifications: userData.notifications || 0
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
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // Load formations from Firebase
  const loadFormations = () => {
    setLoading(true);
    
    const formationsRef = database().ref('/formations');
    
    formationsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert Firebase object to array
        const formationsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        
        // Sort by date (newest first)
        formationsList.sort((a, b) => {
          const dateA = new Date(a.createdAt || a.date || 0);
          const dateB = new Date(b.createdAt || b.date || 0);
          return dateB - dateA;
        });
        
        setFormations(formationsList);
        
        // Count notifications (you can customize this logic)
        const newNotifications = formationsList.filter(f => {
          const creationDate = new Date(f.createdAt || f.date);
          const now = new Date();
          const diffDays = Math.floor((now - creationDate) / (1000 * 60 * 60 * 24));
          return diffDays <= 3; // New formations in last 3 days
        }).length;
        
        setNotifications(newNotifications);
        setUserData(prev => ({ ...prev, notifications: newNotifications }));
      } else {
        setFormations([]);
        setNotifications(0);
      }
      setLoading(false);
    });

    // Cleanup listener on unmount
    return () => formationsRef.off();
  };

  // Refresh data on pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserData();
    loadFormations();
    setRefreshing(false);
  }, []);

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'Date non spécifiée';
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

  // Format price
  const formatPrice = (price) => {
    const numPrice = Number(price) || 0;
    return numPrice.toLocaleString('fr-FR') + ' FCFA';
  };

  // Handle formation press
  const handleFormationPress = (formation) => {
    setSelectedFormation(formation);
    setModalVisible(true);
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
          {/* Section Title */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nos Formations</Text>
            <Text style={styles.sectionSubtitle}>
              {formations.length} formation{formations.length > 1 ? 's' : ''} disponible{formations.length > 1 ? 's' : ''}
            </Text>
          </View>

          {/* Loading Indicator */}
          {loading && formations.length === 0 ? (
            <View style={styles.loadingContainer}>
              <Animated.View style={{ opacity: fadeAnim }}>
                <Icon name="school" size={60} color="#022982" />
                <Text style={styles.loadingText}>Chargement des formations...</Text>
              </Animated.View>
            </View>
          ) : (
            <>
              {/* Formations Grid */}
              <View style={styles.gridSection}>
                <View style={styles.grid}>
                  {formations.length > 0 ? (
                    formations.map((formation, index) => {
                      // Individual card animation
                      const cardAnim = new Animated.Value(0);
                      Animated.timing(cardAnim, {
                        toValue: 1,
                        duration: 500,
                        delay: index * 100,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                      }).start();

                      return (
                        <Animated.View 
                          key={formation.id} 
                          style={[
                            styles.gridItem,
                            {
                              opacity: cardAnim,
                              transform: [{
                                translateY: cardAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [50, 0]
                                })
                              }]
                            }
                          ]}
                        >
                          <TouchableOpacity
                            onPress={() => handleFormationPress(formation)}
                            activeOpacity={0.7}
                            style={styles.gridItemContent}
                          >
                            {formation.image ? (
                              <Image 
                                source={{ uri: formation.image }} 
                                style={styles.formationImage}
                                resizeMode="cover"
                              />
                            ) : (
                              <View style={styles.imagePlaceholder}>
                                <Icon name="school" size={40} color="#ccc" />
                              </View>
                            )}
                            
                            <View style={styles.formationInfo}>
                              <Text style={styles.formationTitle} numberOfLines={2}>
                                {formation.title || 'Sans titre'}
                              </Text>
                              
                              {formation.instructor && (
                                <View style={styles.infoRow}>
                                  <Icon name="person" size={14} color="#666" />
                                  <Text style={styles.infoText} numberOfLines={1}>
                                    {formation.instructor}
                                  </Text>
                                </View>
                              )}
                              
                              <View style={styles.infoRow}>
                                <Icon name="event" size={14} color="#666" />
                                <Text style={styles.infoText}>
                                  {formatDate(formation.date)}
                                </Text>
                              </View>
                              
                              {formation.duration && (
                                <View style={styles.infoRow}>
                                  <Icon name="schedule" size={14} color="#666" />
                                  <Text style={styles.infoText}>
                                    {formation.duration}
                                  </Text>
                                </View>
                              )}
                              
                              {formation.price > 0 && (
                                <Text style={styles.formationPrice}>
                                  {formatPrice(formation.price)}
                                </Text>
                              )}
                            </View>

                            <View style={styles.viewDetailsBadge}>
                              <Text style={styles.viewDetailsText}>Détails</Text>
                              <Icon name="chevron-right" size={16} color="#022982" />
                            </View>
                          </TouchableOpacity>
                        </Animated.View>
                      );
                    })
                  ) : (
                    <View style={styles.emptyContainer}>
                      <Icon name="school" size={60} color="#ccc" />
                      <Text style={styles.emptyText}>Aucune formation disponible</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Voir Plus Button - only show if there are many formations */}
              {formations.length > 6 && (
                <TouchableOpacity style={styles.voisButton}>
                  <Text style={styles.voisButtonText}>VOIR PLUS</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {/* Bottom spacer for navigation */}
          <View style={{ height: responsiveVertical(100) }} />
        </ScrollView>

        {/* Formation Details Modal */}
        <Modal
          visible={modalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setModalVisible(false)}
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
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Détails de la Formation</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedFormation && (
                  <View style={styles.modalBody}>
                    {selectedFormation.image && (
                      <Image 
                        source={{ uri: selectedFormation.image }} 
                        style={styles.modalImage}
                        resizeMode="cover"
                      />
                    )}

                    <Text style={styles.modalFormationTitle}>
                      {selectedFormation.title}
                    </Text>

                    {selectedFormation.instructor && (
                      <View style={styles.modalInfoRow}>
                        <Icon name="person" size={20} color="#022982" />
                        <Text style={styles.modalInfoText}>
                          Formateur: {selectedFormation.instructor}
                        </Text>
                      </View>
                    )}

                    <View style={styles.modalInfoRow}>
                      <Icon name="event" size={20} color="#022982" />
                      <Text style={styles.modalInfoText}>
                        Date: {formatDate(selectedFormation.date)}
                      </Text>
                    </View>

                    {selectedFormation.duration && (
                      <View style={styles.modalInfoRow}>
                        <Icon name="schedule" size={20} color="#022982" />
                        <Text style={styles.modalInfoText}>
                          Durée: {selectedFormation.duration}
                        </Text>
                      </View>
                    )}

                    {selectedFormation.price > 0 && (
                      <View style={styles.modalInfoRow}>
                        <Icon name="attach-money" size={20} color="#022982" />
                        <Text style={styles.modalInfoText}>
                          Prix: {formatPrice(selectedFormation.price)}
                        </Text>
                      </View>
                    )}

                    <View style={styles.modalDivider} />

                    <Text style={styles.modalSectionTitle}>Description</Text>
                    <Text style={styles.modalDescription}>
                      {selectedFormation.description || 'Aucune description disponible'}
                    </Text>

                    <TouchableOpacity style={styles.modalButton}>
                      <Text style={styles.modalButtonText}>S'inscrire à cette formation</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>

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
            style={[styles.navItem, activeTab === 'about' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/about', 'about')}
          >
            <Icon 
              name="info" 
              size={scaleSize(22)} 
              color={activeTab === 'about' ? '#fff' : '#022982'} 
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
    backgroundColor: '#f8f8f8',
  },

  // Beautiful Header Styles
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
    marginBottom: responsiveVertical(15),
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
  sectionHeader: {
    marginBottom: responsiveVertical(20),
  },
  sectionTitle: {
    fontSize: scaleFont(24),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(5),
  },
  sectionSubtitle: {
    fontSize: scaleFont(14),
    color: '#666',
  },
  loadingContainer: {
    paddingVertical: responsiveVertical(50),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: responsiveVertical(10),
    fontSize: scaleFont(16),
    color: '#666',
  },
  emptyContainer: {
    paddingVertical: responsiveVertical(50),
    alignItems: 'center',
    width: '100%',
  },
  emptyText: {
    marginTop: responsiveVertical(10),
    fontSize: scaleFont(16),
    color: '#999',
    fontStyle: 'italic',
  },
  gridSection: {
    marginBottom: responsiveVertical(20),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: responsiveVertical(15),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  gridItemContent: {
    flex: 1,
  },
  formationImage: {
    width: '100%',
    height: responsiveVertical(120),
    backgroundColor: '#f0f0f0',
  },
  imagePlaceholder: {
    width: '100%',
    height: responsiveVertical(120),
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formationInfo: {
    padding: responsiveHorizontal(12),
    paddingTop: responsiveVertical(10),
  },
  formationTitle: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#333',
    marginBottom: responsiveVertical(6),
    height: responsiveVertical(40),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: responsiveVertical(4),
    gap: 4,
  },
  infoText: {
    fontSize: scaleFont(11),
    color: '#666',
    flex: 1,
  },
  formationPrice: {
    fontSize: scaleFont(14),
    fontWeight: 'bold',
    color: '#022982',
    marginTop: responsiveVertical(6),
  },
  viewDetailsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: responsiveHorizontal(12),
    paddingBottom: responsiveVertical(10),
    gap: 4,
  },
  viewDetailsText: {
    fontSize: scaleFont(11),
    color: '#022982',
    fontWeight: '500',
  },
  voisButton: {
    backgroundColor: '#022982',
    paddingVertical: responsiveVertical(16),
    borderRadius: 30,
    alignItems: 'center',
    marginTop: responsiveVertical(10),
    marginBottom: responsiveVertical(20),
  },
  voisButtonText: {
    color: '#fff',
    fontSize: scaleFont(16),
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: responsiveHorizontal(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(20),
  },
  modalTitle: {
    fontSize: scaleFont(18),
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    gap: responsiveVertical(12),
  },
  modalImage: {
    width: '100%',
    height: responsiveVertical(200),
    borderRadius: 12,
    marginBottom: responsiveVertical(10),
  },
  modalFormationTitle: {
    fontSize: scaleFont(20),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(5),
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: responsiveVertical(5),
  },
  modalInfoText: {
    fontSize: scaleFont(14),
    color: '#666',
    flex: 1,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: responsiveVertical(15),
  },
  modalSectionTitle: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#333',
    marginBottom: responsiveVertical(8),
  },
  modalDescription: {
    fontSize: scaleFont(14),
    color: '#666',
    lineHeight: 20,
    marginBottom: responsiveVertical(20),
  },
  modalButton: {
    backgroundColor: '#022982',
    paddingVertical: responsiveVertical(15),
    borderRadius: 30,
    alignItems: 'center',
    marginTop: responsiveVertical(10),
    marginBottom: responsiveVertical(20),
  },
  modalButtonText: {
    color: '#fff',
    fontSize: scaleFont(16),
    fontWeight: '600',
  },
  // Bottom Navigation Styles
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

export default App;