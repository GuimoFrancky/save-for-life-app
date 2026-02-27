import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,

    Animated,
    Dimensions,
    Easing,
    Image,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import Firebase
import database from '@react-native-firebase/database';
// Import the config to ensure Firebase is initialized
import '../config/firabase';

const { width, height } = Dimensions.get('window');

// Responsive sizing functions
const scaleFont = (size) => {
  const baseWidth = 375;
  const scale = width / baseWidth;
  const newSize = size * scale;
  return Math.min(newSize, size * 1.5);
};

const scaleSize = (size) => {
  const baseWidth = 375;
  const scale = width / baseWidth;
  const newSize = size * scale;
  return Math.min(newSize, size * 1.5);
};

// Responsive spacing
const responsiveVertical = (size) => height * (size / 812);
const responsiveHorizontal = (size) => width * (size / 375);

// Deposit Card Component - Moved outside to avoid hooks in render
const DepositCard = ({ deposit, index, onPress }) => {
  const cardAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 500,
      delay: index * 100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified': return '#4CAF50';
      case 'approved': return '#4CAF50';
      case 'rejected': return '#F44336';
      default: return '#FF9800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
      case 'approved': return 'check-circle';
      case 'rejected': return 'cancel';
      default: return 'hourglass-empty';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'verified':
      case 'approved': return 'Vérifié';
      case 'rejected': return 'Rejeté';
      default: return 'En attente';
    }
  };

  return (
    <Animated.View
      style={[
        styles.depositCard,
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
        style={styles.depositCardContent}
        onPress={() => onPress(deposit)}
        activeOpacity={0.7}
      >
        <View style={styles.depositHeader}>
          <View style={styles.depositInfo}>
            <Text style={[styles.depositName, { fontSize: scaleFont(16) }]}>{deposit.name}</Text>
            <Text style={[styles.depositDate, { fontSize: scaleFont(12) }]}>{deposit.date}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(deposit.status) + '20' }]}>
            <Icon name={getStatusIcon(deposit.status)} size={scaleSize(16)} color={getStatusColor(deposit.status)} />
            <Text style={[styles.statusText, { color: getStatusColor(deposit.status), fontSize: scaleFont(11) }]}>
              {getStatusText(deposit.status)}
            </Text>
          </View>
        </View>
        
        <View style={styles.depositFooter}>
          <Text style={[styles.depositAmount, { fontSize: scaleFont(20) }]}>
            {deposit.amount.toLocaleString()} FCFA
          </Text>
          {deposit.proofImage && (
            <View style={styles.proofIndicator}>
              <Icon name="image" size={scaleSize(20)} color="#007AFF" />
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const DepositPage = () => {
  const router = useRouter();
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  // State for deposit data
  const [deposits, setDeposits] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageBase64, setSelectedImageBase64] = useState(null);
  const [selectedImageUri, setSelectedImageUri] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [amount, setAmount] = useState('');
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [showUploadForm, setShowUploadForm] = useState(false);
  
  // File input reference
  const fileInputRef = useRef(null);

  // Statistics
  const [totalAmount, setTotalAmount] = useState(0);

  // Convert file to Base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  // Handle file selection from HTML input
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Erreur', 'Veuillez sélectionner une image valide');
      return;
    }

    // Validate file size (max 2MB for database storage)
    if (file.size > 2 * 1024 * 1024) {
      alert('Erreur', 'L\'image ne doit pas dépasser 2MB');
      return;
    }

    try {
      setIsUploading(true);
      
      // Create object URL for preview
      const objectUrl = URL.createObjectURL(file);
      setSelectedImageUri(objectUrl);
      setSelectedImage(file);
      
      // Convert to Base64
      const base64 = await fileToBase64(file);
      setSelectedImageBase64(base64);
      
      console.log('Image converted to Base64 successfully');
      
    } catch (error) {
      console.error('Error handling file:', error);
      alert('Erreur', 'Erreur lors du traitement du fichier');
    } finally {
      setIsUploading(false);
    }
  };

  // Get current user from AsyncStorage
  const getCurrentUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('currentUser');
      const storedUserId = await AsyncStorage.getItem('currentUserId');
      
      if (storedUser && storedUserId) {
        const user = JSON.parse(storedUser);
        setUserId(storedUserId);
        setUserName(user.firstName || 'Utilisateur');
        return { userId: storedUserId, userName: user.firstName || 'Utilisateur' };
      }
      return null;
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  };

  // Initialize Firebase and load data
  useEffect(() => {
    const initialize = async () => {
      try {
        // Get current user
        const user = await getCurrentUser();
        
        if (!user) {
          alert(
            'Session expirée',
            'Veuillez vous reconnecter',
            [
              {
                text: 'OK',
                onPress: () => router.replace('/auth/signIn')
              }
            ]
          );
          return;
        }

        setIsInitialized(true);
        console.log('Firebase database is ready');
        
        // Load deposits
        loadDeposits();
      } catch (error) {
        console.error('Firebase initialization error:', error);
        alert('Erreur', 'Problème de connexion à la base de données');
      }
    };

    initialize();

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
    ]).start();

    // Progress bar animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // Cleanup function
    return () => {
      database().ref('/deposits').off();
    };
  }, []);

  // Load deposits from Firebase
  const loadDeposits = () => {
    setLoading(true);
    
    const depositsRef = database().ref('/deposits');
    
    // Listen for real-time updates
    depositsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert Firebase object to array
        const depositsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        
        // Sort by date (newest first)
        depositsList.sort((a, b) => {
          const dateA = new Date(a.timestamp || a.date);
          const dateB = new Date(b.timestamp || b.date);
          return dateB - dateA;
        });
        
        setDeposits(depositsList);
        
        // Calculate total amount
        const total = depositsList.reduce((sum, d) => sum + (d.amount || 0), 0);
        setTotalAmount(total);
      } else {
        setDeposits([]);
        setTotalAmount(0);
      }
      setLoading(false);
    });
  };

  // Get user's total deposits
  const getUserTotalDeposits = () => {
    return deposits
      .filter(d => d.userId === userId && (d.status === 'verified' || d.status === 'approved'))
      .reduce((sum, d) => sum + (d.amount || 0), 0);
  };

  // Get user's pending deposits
  const getUserPendingDeposits = () => {
    return deposits.filter(d => d.userId === userId && d.status === 'pending').length;
  };

  useEffect(() => {
    // Update total amount when deposits change
    const total = deposits.reduce((sum, d) => sum + (d.amount || 0), 0);
    setTotalAmount(total);
  }, [deposits]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  const generateId = () => {
    return Date.now().toString();
  };

  const handleDeposit = async () => {
    // Validate inputs
    if (!amount) {
      alert('Erreur', 'Veuillez entrer un montant');
      return;
    }

    if (!selectedImageBase64) {
      alert('Erreur', 'Veuillez sélectionner une image de preuve');
      return;
    }

    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue <= 0) {
      alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }

    try {
      const newId = generateId();
      
      const depositData = {
        id: newId,
        userId: userId,
        name: userName || 'Utilisateur',
        amount: amountValue,
        date: new Date().toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: 'pending',
        proofImage: selectedImageBase64, // Store Base64 image directly
        fileName: selectedImage?.name || 'image.jpg',
        fileType: selectedImage?.type || 'image/jpeg',
        timestamp: database.ServerValue.TIMESTAMP
      };

      // Save to Firebase Database directly (image is already in Base64)
      await database().ref(`/deposits/${newId}`).set(depositData);

      // Clear form
      setAmount('');
      setSelectedImage(null);
      setSelectedImageUri(null);
      setSelectedImageBase64(null);
      setShowUploadForm(false);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      alert('Succès', 'Dépôt enregistré avec succès');
      
      // Refresh deposits
      loadDeposits();
      
    } catch (error) {
      console.error('Error saving deposit:', error);
      alert('Erreur', 'Impossible d\'enregistrer le dépôt');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified': return '#4CAF50';
      case 'approved': return '#4CAF50';
      case 'rejected': return '#F44336';
      default: return '#FF9800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
      case 'approved': return 'check-circle';
      case 'rejected': return 'cancel';
      default: return 'hourglass-empty';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'verified':
      case 'approved': return 'Vérifié';
      case 'rejected': return 'Rejeté';
      default: return 'En attente';
    }
  };

  if (loading && deposits.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement des données...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      <SafeAreaView style={styles.container}>
        
        {/* Header with animation */}
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <TouchableOpacity onPress={() => router.push('/Client/home')} style={styles.backButton}>
            <Icon name="arrow-back" size={scaleSize(24)} color="#007AFF" />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(20) }]}>Dépôts</Text>
          <TouchableOpacity style={styles.historyButton} onPress={() => setShowUploadForm(!showUploadForm)}>
            <Icon name={showUploadForm ? "close" : "add"} size={scaleSize(24)} color="#007AFF" />
          </TouchableOpacity>
        </Animated.View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Statistics Cards */}
          <View style={styles.statsContainer}>
            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim, 
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(0, 122, 255, 0.1)'
            }]}>
              <Icon name="account-balance" size={scaleSize(30)} color="#007AFF" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(16), color: '#007AFF' }]}>MTN MONEY</Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>237675422558</Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>RODRICK SEIGNOU</Text>
            </Animated.View>

            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim, 
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(255, 136, 0, 0.1)'
            }]}>
              <Icon name="account-balance" size={scaleSize(30)} color="#ff6600" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(16), color: '#ff6600' }]}>ORANGE MONEY</Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>659797359</Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>RODRICK SEIGNOU</Text>
            </Animated.View>
          </View>

          {/* User Stats */}
          <View style={styles.statsContainer}>
            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim, 
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(76, 175, 80, 0.1)'
            }]}>
              <Icon name="trending-up" size={scaleSize(30)} color="#4CAF50" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(18), color: '#4CAF50' }]}>
                {getUserTotalDeposits().toLocaleString()} F
              </Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>Mes dépôts vérifiés</Text>
            </Animated.View>

            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim, 
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(255, 152, 0, 0.1)'
            }]}>
              <Icon name="hourglass-empty" size={scaleSize(30)} color="#FF9800" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(18), color: '#FF9800' }]}>
                {getUserPendingDeposits()}
              </Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>En attente</Text>
            </Animated.View>
          </View>

          {/* Upload Form */}
          {showUploadForm && (
            <Animated.View 
              style={[
                styles.uploadForm,
                {
                  opacity: fadeAnim,
                  transform: [{
                    translateY: slideAnim.interpolate({
                      inputRange: [0, 50],
                      outputRange: [0, 20]
                    })
                  }]
                }
              ]}
            >
              <Text style={[styles.formTitle, { fontSize: scaleFont(18) }]}>Nouveau Dépôt</Text>
              
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(14) }]}>Montant (FCFA)</Text>
                <TextInput
                  style={[styles.input, { fontSize: scaleFont(16) }]}
                  placeholder="Ex: 50000"
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
              </View>

              <View style={styles.imagePickerContainer}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(14) }]}>Preuve de dépôt</Text>
                
                {/* HTML File Input */}
                <View style={styles.fileInputWrapper}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png, image/jpg, image/jpeg"
                    onChange={handleFileChange}
                    style={styles.fileInput}
                  />
                  <TouchableOpacity 
                    style={styles.customFileButton}
                    onPress={() => fileInputRef.current?.click()}
                  >
                    <Icon name="cloud-upload" size={24} color="#007AFF" />
                    <Text style={styles.customFileButtonText}>
                      {selectedImage ? selectedImage.name : 'Choisir une image'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Image Preview */}
                {selectedImageUri && (
                  <View style={styles.imagePreviewContainer}>
                    <Image 
                      source={{ uri: selectedImageUri }} 
                      style={styles.imagePreview}
                      resizeMode="cover"
                    />
                    <TouchableOpacity 
                      style={styles.removeImageButton}
                      onPress={() => {
                        setSelectedImage(null);
                        setSelectedImageUri(null);
                        setSelectedImageBase64(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                    >
                      <Icon name="close" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* Converting Indicator */}
                {isUploading && (
                  <View style={styles.uploadProgress}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.progressText}>Conversion de l'image...</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity 
                style={[styles.submitButton, isUploading && styles.submitButtonDisabled]}
                onPress={handleDeposit}
                disabled={isUploading}
              >
                <Text style={styles.submitButtonText}>
                  {isUploading ? 'Conversion en cours...' : 'Effectuer le Dépôt'}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Deposit List */}
          <View style={styles.depositList}>
            <Text style={[styles.listTitle, { fontSize: scaleFont(18) }]}>Historique des Dépôts</Text>
            
            {deposits.filter(d => d.userId === userId).length > 0 ? (
              deposits
                .filter(d => d.userId === userId)
                .map((deposit, index) => (
                  <DepositCard 
                    key={deposit.id} 
                    deposit={deposit} 
                    index={index} 
                    onPress={setSelectedDeposit}
                  />
                ))
            ) : (
              <View style={styles.emptyState}>
                <Icon name="history" size={scaleSize(48)} color="#ccc" />
                <Text style={styles.emptyStateText}>Aucun dépôt pour le moment</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Deposit Detail Modal */}
        {selectedDeposit && (
          <TouchableOpacity 
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setSelectedDeposit(null)}
          >
            <Animated.View 
              style={[
                styles.detailModal,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }]
                }
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>Détail du Dépôt</Text>
                <TouchableOpacity onPress={() => setSelectedDeposit(null)}>
                  <Icon name="close" size={scaleSize(24)} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.detailContent}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nom:</Text>
                  <Text style={styles.detailValue}>{selectedDeposit.name}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Montant:</Text>
                  <Text style={[styles.detailValue, { color: '#007AFF', fontWeight: 'bold' }]}>
                    {selectedDeposit.amount.toLocaleString()} FCFA
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date:</Text>
                  <Text style={styles.detailValue}>{selectedDeposit.date}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Statut:</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedDeposit.status) + '20' }]}>
                    <Icon name={getStatusIcon(selectedDeposit.status)} size={16} color={getStatusColor(selectedDeposit.status)} />
                    <Text style={[styles.statusText, { color: getStatusColor(selectedDeposit.status) }]}>
                      {getStatusText(selectedDeposit.status)}
                    </Text>
                  </View>
                </View>

                {selectedDeposit.proofImage && (
                  <View style={styles.proofSection}>
                    <Text style={styles.detailLabel}>Preuve:</Text>
                    <Image 
                      source={{ uri: selectedDeposit.proofImage }} 
                      style={styles.proofImage}
                      resizeMode="cover"
                    />
                  </View>
                )}
              </View>
            </Animated.View>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: responsiveHorizontal(20),
    paddingTop: responsiveVertical(20),
    paddingBottom: responsiveVertical(10),
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: responsiveHorizontal(8),
  },
  headerTitle: {
    fontWeight: 'bold',
    color: '#333',
  },
  historyButton: {
    padding: responsiveHorizontal(8),
  },
  scrollContent: {
    paddingHorizontal: responsiveHorizontal(20),
    paddingBottom: responsiveVertical(30),
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: responsiveVertical(20),
    marginBottom: responsiveVertical(20),
    gap: responsiveHorizontal(10),
  },
  statCard: {
    flex: 1,
    padding: responsiveHorizontal(15),
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontWeight: 'bold',
    marginTop: responsiveVertical(8),
    marginBottom: responsiveVertical(4),
    textAlign: 'center',
  },
  statLabel: {
    color: '#666',
    textAlign: 'center',
  },
  progressSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(20),
    marginBottom: responsiveVertical(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(10),
  },
  progressLabel: {
    color: '#666',
  },
  progressPercentage: {
    fontWeight: '600',
    color: '#4CAF50',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  uploadForm: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(20),
    marginBottom: responsiveVertical(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  formTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(15),
  },
  inputContainer: {
    marginBottom: responsiveVertical(15),
  },
  inputLabel: {
    color: '#666',
    marginBottom: responsiveVertical(5),
  },
  input: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: responsiveHorizontal(15),
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  imagePickerContainer: {
    marginBottom: responsiveVertical(20),
  },
  fileInputWrapper: {
    position: 'relative',
    marginTop: responsiveVertical(10),
  },
  fileInput: {
    position: 'absolute',
    opacity: 0,
    width: '100%',
    height: '100%',
    cursor: 'pointer',
    zIndex: 1,
  },
  customFileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: responsiveHorizontal(15),
    backgroundColor: '#f0f8ff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    gap: 10,
  },
  customFileButtonText: {
    color: '#007AFF',
    fontSize: scaleFont(14),
    fontWeight: '500',
  },
  imagePreviewContainer: {
    position: 'relative',
    marginTop: responsiveVertical(15),
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: responsiveVertical(150),
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 15,
    padding: 5,
  },
  uploadProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: responsiveVertical(10),
    gap: responsiveHorizontal(10),
  },
  progressText: {
    color: '#666',
    fontSize: scaleFont(14),
  },
  submitButton: {
    backgroundColor: '#007AFF',
    padding: responsiveVertical(15),
    borderRadius: 30,
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: scaleFont(16),
    fontWeight: '600',
  },
  depositList: {
    marginTop: responsiveVertical(10),
  },
  listTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(15),
  },
  depositCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: responsiveVertical(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  depositCardContent: {
    padding: responsiveHorizontal(15),
  },
  depositHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(10),
  },
  depositInfo: {
    flex: 1,
  },
  depositName: {
    fontWeight: '600',
    color: '#333',
    marginBottom: responsiveVertical(2),
  },
  depositDate: {
    color: '#999',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveHorizontal(8),
    paddingVertical: responsiveVertical(4),
    borderRadius: 12,
    gap: responsiveHorizontal(4),
  },
  statusText: {
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  depositFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  depositAmount: {
    fontWeight: 'bold',
    color: '#333',
  },
  proofIndicator: {
    padding: responsiveHorizontal(4),
  },
  emptyState: {
    alignItems: 'center',
    padding: responsiveVertical(30),
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  emptyStateText: {
    color: '#999',
    fontSize: scaleFont(14),
    marginTop: responsiveVertical(10),
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: responsiveHorizontal(20),
  },
  detailModal: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: responsiveHorizontal(20),
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(20),
  },
  modalTitle: {
    fontWeight: 'bold',
    color: '#333',
  },
  detailContent: {
    gap: responsiveVertical(12),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: responsiveVertical(8),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    color: '#666',
    fontSize: scaleFont(14),
  },
  detailValue: {
    color: '#333',
    fontSize: scaleFont(14),
    fontWeight: '500',
  },
  proofSection: {
    marginTop: responsiveVertical(10),
  },
  proofImage: {
    width: '100%',
    height: responsiveVertical(200),
    borderRadius: 12,
    marginTop: responsiveVertical(10),
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
});

export default DepositPage;