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
  ImageBackground,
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

const AboutPage = ({ navigation }) => {
  const router = useRouter();
  
  // State for about data from Firebase
  const [aboutData, setAboutData] = useState({
    mission: '',
    vision: '',
    history: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    image: '',
    members: [],
    stats: []
  });
  
  // Separate state for members data
  const [members, setMembers] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Animation values
  const fadeAnim1 = useRef(new Animated.Value(0)).current;
  const slideAnim1 = useRef(new Animated.Value(50)).current;
  const scaleAnim1 = useRef(new Animated.Value(0.9)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const bgImageAnim = useRef(new Animated.Value(0)).current;
  
  // Create animation refs for cards
  const cardAnimations = useRef([]);
  if (cardAnimations.current.length === 0) {
    cardAnimations.current = [...Array(8)].map(() => new Animated.Value(0));
  }

  const [activeTab, setActiveTab] = useState('about');
  
  const handleNavigation = (route, tabName) => {
    setActiveTab(tabName);
    router.push(route);
  };
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const headerAnim = useRef(new Animated.Value(-100)).current;
  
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

  // Load about data from Firebase
  const loadAboutData = async () => {
    try {
      const aboutRef = database().ref('/about');
      const snapshot = await aboutRef.once('value');
      const data = snapshot.val();
      
      if (data) {
        setAboutData({
          mission: data.mission || 'Save For Life est une communauté de jeunes entrepreneurs dont l\'objectif est la création de richesses.',
          vision: data.vision || 'Devenir le leader de l\'entrepreneuriat jeune en Afrique.',
          history: data.history || 'Fondée en 2020, Save For Life a accompagné plus de 1000 jeunes entrepreneurs.',
          contactEmail: data.contactEmail || 'info@saveforlife.com',
          contactPhone: data.contactPhone || '+237675422558',
          address: data.address || 'Douala, Cameroun',
          image: data.image || '',
          members: aboutData.members, // Preserve members from separate state
          stats: data.stats || [
            { icon: 'people', number: '1000+', label: 'Membres', color: '#022982' },
            { icon: 'school', number: '15+', label: 'Formations', color: '#ff0000' },
          ]
        });
      }
    } catch (error) {
      console.error('Error loading about data:', error);
    }
  };

  // Load members data from Firebase
  const loadMembersData = async () => {
    try {
      const membersRef = database().ref('/members');
      const snapshot = await membersRef.once('value');
      const data = snapshot.val();
      
      let processedMembers = [];
      
      if (data) {
        // Check if data is an array
        if (Array.isArray(data)) {
          processedMembers = data;
        } 
        // Check if it's an object with numeric keys (Firebase object)
        else if (typeof data === 'object' && data !== null) {
          processedMembers = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          }));
        }
      }
      
      // If no members found, use default
      if (processedMembers.length === 0) {
        processedMembers = [
          { name: 'RODRICK SEIGNOU', role: 'Fondateur', icon: 'person' },
          { name: 'MAMBANDA CHICO', role: 'Co-fondateur', icon: 'person' },
          { name: 'MARIE CLAIRE', role: 'Marketing', icon: 'person' },
          { name: 'JEAN PAUL', role: 'Technique', icon: 'person' }
        ];
      }
      
      setMembers(processedMembers);
      
      // Also update aboutData with members
      setAboutData(prev => ({
        ...prev,
        members: processedMembers
      }));
      
    } catch (error) {
      console.error('Error loading members data:', error);
    }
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
            notifications: freshUserData.notifications || 0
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
    }
  };

  // Refresh data on pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadUserData(), loadAboutData(), loadMembersData()]);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    // Load data
    Promise.all([loadUserData(), loadAboutData(), loadMembersData()]).finally(() => {
      setLoading(false);
    });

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

    // About page specific animations
    Animated.parallel([
      Animated.timing(fadeAnim1, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim1, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim1, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.elastic(1),
        useNativeDriver: true,
      }),
      Animated.timing(bgImageAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Staggered card animations
    Animated.stagger(150, cardAnimations.current.map(anim => 
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    )).start();

    // Set up real-time listener for about data updates
    const aboutRef = database().ref('/about');
    aboutRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setAboutData(prev => ({
          ...prev,
          ...data,
          members: prev.members, // Preserve members from separate state
          stats: data.stats || prev.stats
        }));
      }
    });

    // Set up real-time listener for members data updates
    const membersRef = database().ref('/members');
    membersRef.on('value', (snapshot) => {
      const data = snapshot.val();
      
      let processedMembers = [];
      
      if (data) {
        if (Array.isArray(data)) {
          processedMembers = data;
        } else if (typeof data === 'object' && data !== null) {
          processedMembers = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
          }));
        }
      }
      
      setMembers(processedMembers);
      setAboutData(prev => ({
        ...prev,
        members: processedMembers
      }));
    });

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
              notifications: data.notifications || prev.notifications || 0,
            }));
          }
        });
      }
    };

    setupListeners();

    // Cleanup listeners
    return () => {
      database().ref('/about').off();
      database().ref('/members').off();
      database().ref('/register').off();
    };
  }, []);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  const bgImageScale = bgImageAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1.2, 1]
  });

  const openLink = (url) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Erreur', 'Impossible d\'ouvrir ce lien');
    });
  };

  // Format phone number for tel link
  const formatPhoneForLink = (phone) => {
    return phone.replace(/\s/g, '');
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
          {/* Header with Animation */}
          <Animated.View 
            style={[
              styles.header1,
              {
                opacity: fadeAnim1,
                transform: [{ translateY: slideAnim1 }]
              }
            ]}
          >
            <Text style={[styles.headerTitle1, { fontSize: scaleFont(20) }]}>À Propos de Nous</Text>
          </Animated.View>

          {/* Hero Section with Background Image */}
          <Animated.View 
            style={[
              styles.heroSection,
              {
                opacity: fadeAnim1,
                transform: [{ scale: scaleAnim1 }]
              }
            ]}
          >
            {aboutData.image ? (
              <Animated.View style={[styles.heroBackgroundContainer, { transform: [{ scale: bgImageScale }] }]}>
                <ImageBackground
                  source={{ uri: aboutData.image }}
                  style={styles.heroBackground}
                  resizeMode="cover"
                >
                  <View style={styles.heroOverlay}>
                    <Animated.View style={[styles.logoContainer, { transform: [{ rotate }] }]}>
                      <Icon name="savings" size={scaleSize(60)} color="#ffff00" />
                    </Animated.View>
                    <Text style={[styles.appName, { fontSize: scaleFont(28) }]}>Save For Life</Text>
                    <Text style={[styles.tagline, { fontSize: scaleFont(14) }]}>LE FUTUR PARLE AU PRESENT</Text>
                  </View>
                </ImageBackground>
              </Animated.View>
            ) : (
              <View style={styles.heroContent}>
                <Animated.View style={[styles.logoContainer, { transform: [{ rotate }] }]}>
                  <Icon name="savings" size={scaleSize(60)} color="#ffff00" />
                </Animated.View>
                <Text style={[styles.appName, { fontSize: scaleFont(28) }]}>Save For Life</Text>
                <Text style={[styles.tagline, { fontSize: scaleFont(14) }]}>LE FUTUR PARLE AU PRESENT</Text>
              </View>
            )}
          </Animated.View>

          {/* Stats Cards - Dynamic from Firebase */}
          <View style={styles.statsContainer}>
            {aboutData.stats && aboutData.stats.map((stat, index) => (
              <Animated.View 
                key={index}
                style={[
                  styles.statCard,
                  {
                    opacity: cardAnimations.current[index] || 1,
                    transform: [{
                      translateY: (cardAnimations.current[index]?.interpolate({
                        inputRange: [0, 1],
                        outputRange: [30, 0]
                      }) || 0)
                    }],
                    backgroundColor: stat.color + '20',
                  }
                ]}
              >
                <Icon name={stat.icon} size={scaleSize(30)} color={stat.color} />
                <Text style={[styles.statNumber, { fontSize: scaleFont(20), color: stat.color }]}>
                  {stat.number}
                </Text>
                <Text style={[styles.statLabel, { fontSize: scaleFont(12) }]}>{stat.label}</Text>
              </Animated.View>
            ))}
          </View>

          {/* Mission Section */}
          <Animated.View 
            style={[
              styles.descriptionCard,
              {
                opacity: cardAnimations.current[4] || 1,
                transform: [{
                  translateY: (cardAnimations.current[4]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0)
                }]
              }
            ]}
          >
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(18), color: '#022982' }]}>Notre Mission</Text>
            <Text style={[styles.description, { fontSize: scaleFont(14) }]}>
              {aboutData.mission}
            </Text>
          </Animated.View>

          {/* Vision Section */}
          <Animated.View 
            style={[
              styles.descriptionCard,
              {
                opacity: cardAnimations.current[5] || 1,
                transform: [{
                  translateY: (cardAnimations.current[5]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0)
                }]
              }
            ]}
          >
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(18), color: '#ff0000' }]}>Notre Vision</Text>
            <Text style={[styles.description, { fontSize: scaleFont(14) }]}>
              {aboutData.vision}
            </Text>
          </Animated.View>

          {/* History Section */}
          <Animated.View 
            style={[
              styles.descriptionCard,
              {
                opacity: cardAnimations.current[6] || 1,
                transform: [{
                  translateY: (cardAnimations.current[6]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0)
                }]
              }
            ]}
          >
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(18), color: '#4CAF50' }]}>Notre Histoire</Text>
            <Text style={[styles.description, { fontSize: scaleFont(14) }]}>
              {aboutData.history}
            </Text>
          </Animated.View>

          {/* Team Section - Dynamic from Firebase */}
          <Animated.View 
            style={[
              styles.teamSection,
              {
                opacity: cardAnimations.current[7] || 1,
                transform: [{
                  translateY: (cardAnimations.current[7]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0)
                }]
              }
            ]}
          >
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Notre Équipe</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamScroll}>
              {members.length > 0 ? (
                members.map((member, index) => (
                  <View key={member.id || index} style={styles.teamCard}>
                    <View style={styles.avatar}>
                      {member.image ? (
                        <Image 
                          source={{ uri: member.image }} 
                          style={styles.memberImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <Icon name={member.icon || 'person'} size={scaleSize(30)} color="#007AFF" />
                      )}
                    </View>
                    <Text style={[styles.memberName, { fontSize: scaleFont(14) }]}>{member.name}</Text>
                    <Text style={[styles.memberRole, { fontSize: scaleFont(12) }]}>{member.role}</Text>
                  </View>
                ))
              ) : (
                <View style={styles.noDataContainer}>
                  <Text style={styles.noDataText}>Aucun membre disponible</Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>

          {/* Contact Section - Dynamic from Firebase */}
          <Animated.View 
            style={[
              styles.contactSection,
              {
                opacity: cardAnimations.current[8] || 1,
                transform: [{
                  translateY: (cardAnimations.current[8]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0]
                  }) || 0)
                }]
              }
            ]}
          >
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Contact</Text>
            
            {aboutData.address && (
              <View style={styles.contactItem}>
                <Icon name="location-on" size={scaleSize(20)} color="#022982" />
                <Text style={[styles.contactText, { fontSize: scaleFont(14) }]}>{aboutData.address}</Text>
              </View>
            )}
            
            <TouchableOpacity 
              style={styles.contactItem} 
              onPress={() => openLink(`tel:${formatPhoneForLink(aboutData.contactPhone)}`)}
            >
              <Icon name="phone" size={scaleSize(20)} color="#022982" />
              <Text style={[styles.contactText, { fontSize: scaleFont(14) }]}>{aboutData.contactPhone}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.contactItem} 
              onPress={() => openLink(`mailto:${aboutData.contactEmail}`)}
            >
              <Icon name="email" size={scaleSize(20)} color="#022982" />
              <Text style={[styles.contactText, { fontSize: scaleFont(14) }]}>{aboutData.contactEmail}</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Footer spacer for bottom nav */}
          <View style={{ height: responsiveVertical(80) }} />
        </ScrollView>

        {/* Beautiful Bottom Navigation */}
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
            onPress={() => handleNavigation('/Client/about', 'about')}
          >
            <View style={styles.centralButton}>
              <Icon name="info" size={scaleSize(22)} color="#fff" />
            </View>
            <Text style={[styles.navLabel, activeTab === 'about' && styles.activeNavLabel]}>
              About
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.navItem, activeTab === 'home' && styles.activeNavItem]} 
            onPress={() => handleNavigation('/Client/home', 'home')}
          >
            <Icon 
              name="home" 
              size={scaleSize(22)} 
              color={activeTab === 'home' ? '#fff' : '#022982'} 
            />
            <Text style={[styles.navLabel, activeTab === 'home' && styles.activeNavLabel]}>
              Accueil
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
    paddingTop: responsiveVertical(10),
    paddingBottom: responsiveVertical(20),
  },
  header1: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(20),
  },
  headerTitle1: {
    fontWeight: 'bold',
    color: '#333',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: responsiveVertical(25),
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  heroBackgroundContainer: {
    width: '100%',
    height: responsiveVertical(300),
  },
  heroBackground: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: responsiveHorizontal(20),
  },
  heroContent: {
    width: '100%',
    height: responsiveVertical(300),
    backgroundColor: '#022982',
    justifyContent: 'center',
    alignItems: 'center',
    padding: responsiveHorizontal(20),
  },
  logoContainer: {
    width: scaleSize(100),
    height: scaleSize(100),
    borderRadius: scaleSize(50),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: responsiveVertical(15),
    borderWidth: 2,
    borderColor: '#ffff00',
  },
  appName: {
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: responsiveVertical(5),
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  tagline: {
    color: '#ffff00',
    letterSpacing: 1,
    textAlign: 'center',
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: responsiveVertical(20),
  },
  statCard: {
    width: '48%',
    padding: responsiveHorizontal(15),
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: responsiveVertical(10),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statNumber: {
    fontWeight: 'bold',
    marginTop: responsiveVertical(8),
    marginBottom: responsiveVertical(4),
  },
  statLabel: {
    color: '#666',
    textAlign: 'center',
  },
  descriptionCard: {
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
  description: {
    color: '#666',
    lineHeight: 22,
    textAlign: 'center',
  },
  sectionTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(10),
    textAlign: 'center',
  },
  teamSection: {
    marginBottom: responsiveVertical(20),
  },
  teamScroll: {
    flexDirection: 'row',
  },
  teamCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(15),
    alignItems: 'center',
    marginRight: responsiveHorizontal(15),
    width: scaleSize(130),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  avatar: {
    width: scaleSize(60),
    height: scaleSize(60),
    borderRadius: scaleSize(30),
    backgroundColor: 'rgba(0,122,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: responsiveVertical(10),
    overflow: 'hidden',
  },
  memberImage: {
    width: '100%',
    height: '100%',
  },
  memberName: {
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: responsiveVertical(4),
  },
  memberRole: {
    color: '#666',
    textAlign: 'center',
  },
  contactSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(20),
    marginBottom: responsiveVertical(20),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: responsiveVertical(12),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  contactText: {
    color: '#666',
    marginLeft: responsiveHorizontal(15),
    flex: 1,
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
  noDataContainer: {
    padding: responsiveVertical(20),
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  noDataText: {
    fontSize: scaleFont(14),
    color: '#999',
    fontStyle: 'italic',
  },
});

export default AboutPage;