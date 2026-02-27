import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Easing,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
// Import Firebase
import database from '@react-native-firebase/database';
// Import the config to ensure Firebase is initialized
import '../config/firabase';

const { width, height } = Dimensions.get('window');

// Responsive sizing for mobile
const scaleFont = (size) => {
  const baseWidth = 375;
  const scale = Math.min(width / baseWidth, 1.2);
  return size * scale;
};

const scaleSize = (size) => {
  const baseWidth = 375;
  const scale = Math.min(width / baseWidth, 1.2);
  return size * scale;
};

const responsiveVertical = (size) => {
  const baseHeight = 812;
  const scale = Math.min(height / baseHeight, 1.2);
  return size * scale;
};

const responsiveHorizontal = (size) => {
  const baseWidth = 375;
  const scale = Math.min(width / baseWidth, 1.2);
  return size * scale;
};

const WithdrawalPage = ({ navigation }) => {
  const router = useRouter();
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(true);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  
  // State
  const [withdrawals, setWithdrawals] = useState([]);
  const [amount, setAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState('mobile');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [userId, setUserId] = useState('user1'); // This should come from your auth system

  // Store animation values for cards - FIX: Initialize as empty array
  const [cardAnims, setCardAnims] = useState([]);

  const withdrawalMethods = [
    { id: 'mobile', name: 'Mobile Money', icon: 'phone-android', fee: 500 },
    { id: 'bank', name: 'Banque', icon: 'account-balance', fee: 1000 },
    { id: 'wave', name: 'Wave', icon: 'waves', fee: 300 },
    { id: 'orange', name: 'Orange Money', icon: 'sim-card', fee: 400 },
  ];

  // Initialize Firebase and load data
  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        // Check if database is available
        const testRef = database().ref('.info/connected');
        setIsInitialized(true);
        console.log('Firebase database is ready');
        
        // Load withdrawals
        loadWithdrawals();
      } catch (error) {
        console.error('Firebase initialization error:', error);
        Alert.alert('Erreur', 'Problème de connexion à la base de données');
      }
    };

    initializeFirebase();

    // Page entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(headerAnim, {
        toValue: 0,
        duration: 500,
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

    // Cleanup function
    return () => {
      database().ref('/withdrawals').off();
    };
  }, []);

  // Load withdrawals from Firebase
  const loadWithdrawals = () => {
    setLoading(true);
    
    const withdrawalsRef = database().ref('/withdrawals');
    
    // Listen for real-time updates
    withdrawalsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert Firebase object to array
        const withdrawalsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        
        // Sort by date (newest first)
        withdrawalsList.sort((a, b) => {
          const dateA = new Date(a.timestamp || a.date);
          const dateB = new Date(b.timestamp || b.date);
          return dateB - dateA;
        });
        
        setWithdrawals(withdrawalsList);
        
        // FIX: Create animation values for each card AFTER we have data
        const newAnims = withdrawalsList.map(() => new Animated.Value(0));
        setCardAnims(newAnims);
        
        // Animate cards after they're created
        setTimeout(() => {
          newAnims.forEach((anim, index) => {
            Animated.timing(anim, {
              toValue: 1,
              duration: 500,
              delay: 300 + index * 100,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          });
        }, 100);
      } else {
        setWithdrawals([]);
        setCardAnims([]);
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    // Form animation
    if (showForm) {
      Animated.spring(formAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(formAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [showForm]);

  // Generate unique ID
  const generateId = () => {
    return Date.now().toString();
  };

  // Handle withdrawal request
  const handleWithdrawal = () => {
    if (!amount || !accountNumber || !accountName) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue < 1000) {
      Alert.alert('Erreur', 'Le montant minimum est de 1000 FCFA');
      return;
    }

    setModalVisible(true);
  };

  // Confirm and save withdrawal to Firebase
  const confirmWithdrawal = async () => {
    setModalVisible(false);
    setIsProcessing(true);
    
    try {
      const selectedMethodData = withdrawalMethods.find(m => m.id === selectedMethod);
      const newId = generateId();
      
      const withdrawalData = {
        id: newId,
        userId: userId,
        name: accountName,
        amount: parseFloat(amount),
        method: selectedMethodData?.name,
        methodId: selectedMethod,
        account: accountNumber,
        // fee: selectedMethodData?.fee,
        date: new Date().toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        timestamp: database.ServerValue.TIMESTAMP,
        status: 'pending',
        createdAt: database.ServerValue.TIMESTAMP
      };

      // Save to Firebase
      await database().ref(`/withdrawals/${newId}`).set(withdrawalData);

      // Clear form
      setAmount('');
      setAccountNumber('');
      setAccountName('');
      setShowForm(false);
      
      Alert.alert('Succès', 'Demande de retrait enregistrée');
    } catch (error) {
      console.error('Error saving withdrawal:', error);
      Alert.alert('Erreur', 'Impossible d\'enregistrer la demande');
    } finally {
      setIsProcessing(false);
    }
  };

  // Get user's total withdrawals
  const getUserTotalWithdrawals = () => {
    return withdrawals
      .filter(w => w.userId === userId)
      .reduce((sum, w) => sum + (w.amount || 0), 0);
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'rejected': return '#F44336';
      default: return '#FF9800';
    }
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved': return 'check-circle';
      case 'rejected': return 'cancel';
      default: return 'hourglass-empty';
    }
  };

  // Get status text
  const getStatusText = (status) => {
    switch (status) {
      case 'approved': return 'Approuvé';
      case 'rejected': return 'Rejeté';
      default: return 'En attente';
    }
  };

  const formTranslateY = formAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [50, 0],
  });

  const formScale = formAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  if (loading && withdrawals.length === 0) {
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
        {/* Header */}
        <Animated.View 
          style={[
            styles.header,
            {
              transform: [{ translateY: headerAnim }],
              opacity: fadeAnim,
            }
          ]}
        >
          <TouchableOpacity onPress={() => router.push('/Client/home')} style={styles.backButton}>
            <Icon name="arrow-back" size={scaleSize(24)} color="#007AFF" />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(20) }]}>Retraits</Text>
          <TouchableOpacity 
            style={[styles.addButton, showForm && styles.addButtonActive]} 
            onPress={() => setShowForm(!showForm)}
          >
            <Animated.View style={{ transform: [{ rotate: showForm ? '45deg' : '0deg' }] }}>
              <Icon name="add" size={scaleSize(24)} color={showForm ? '#fff' : '#007AFF'} />
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(0, 122, 255, 0.1)'
            }]}>
              <Icon name="account-balance" size={scaleSize(28)} color="#007AFF" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(18), color: '#007AFF' }]}>
                {withdrawals.filter(w => w.userId === userId).length}
              </Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>Mes retraits</Text>
            </Animated.View>

            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(76, 175, 80, 0.1)'
            }]}>
              <Icon name="trending-up" size={scaleSize(28)} color="#4CAF50" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(18), color: '#4CAF50' }]}>
                {getUserTotalWithdrawals().toLocaleString()} F
              </Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>Total retiré</Text>
            </Animated.View>

            <Animated.View style={[styles.statCard, { 
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
              backgroundColor: 'rgba(255, 152, 0, 0.1)'
            }]}>
              <Icon name="hourglass-empty" size={scaleSize(28)} color="#FF9800" />
              <Text style={[styles.statNumber, { fontSize: scaleFont(18), color: '#FF9800' }]}>
                {withdrawals.filter(w => w.userId === userId && w.status === 'pending').length}
              </Text>
              <Text style={[styles.statLabel, { fontSize: scaleFont(11) }]}>En attente</Text>
            </Animated.View>
          </View>

          {/* Form */}
          {showForm && (
            <Animated.View 
              style={[
                styles.formContainer,
                {
                  opacity: formAnim,
                  transform: [
                    { translateY: formTranslateY },
                    { scale: formScale }
                  ],
                }
              ]}
            >
              <Text style={[styles.formTitle, { fontSize: scaleFont(16) }]}>Nouveau retrait</Text>
              
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>Nom complet</Text>
                <TextInput
                  style={[styles.input, { fontSize: scaleFont(14) }]}
                  placeholder="Votre nom"
                  value={accountName}
                  onChangeText={setAccountName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>Montant (FCFA)</Text>
                <TextInput
                  style={[styles.input, { fontSize: scaleFont(14) }]}
                  placeholder="Ex: 50000"
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>Méthode</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.methodsRow}>
                    {withdrawalMethods.map((method) => (
                      <TouchableOpacity
                        key={method.id}
                        style={[
                          styles.methodCard,
                          selectedMethod === method.id && styles.selectedMethod,
                        ]}
                        onPress={() => setSelectedMethod(method.id)}
                      >
                        <Icon 
                          name={method.icon} 
                          size={scaleSize(20)} 
                          color={selectedMethod === method.id ? '#007AFF' : '#666'} 
                        />
                        <Text style={[styles.methodName, { fontSize: scaleFont(10) }]}>{method.name}</Text>
                        {/* <Text style={[styles.methodFee, { fontSize: scaleFont(9) }]}>{method.fee} F</Text> */}
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>Numéro de compte</Text>
                <TextInput
                  style={[styles.input, { fontSize: scaleFont(14) }]}
                  placeholder="Ex: 677123456"
                  keyboardType="phone-pad"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                />
              </View>

              {isProcessing ? (
                <View style={styles.processingContainer}>
                  <ActivityIndicator size="small" color="#007AFF" />
                  <Text style={[styles.processingText, { fontSize: scaleFont(12) }]}>Traitement...</Text>
                </View>
              ) : (
                <TouchableOpacity 
                  style={[styles.submitButton, (!amount || !accountNumber || !accountName) && styles.submitButtonDisabled]}
                  onPress={handleWithdrawal}
                  disabled={!amount || !accountNumber || !accountName}
                >
                  <Text style={[styles.submitButtonText, { fontSize: scaleFont(14) }]}>Demander</Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          )}

          {/* History */}
          <View style={styles.historyContainer}>
            <Text style={[styles.historyTitle, { fontSize: scaleFont(16) }]}>Historique</Text>
            
            {withdrawals.length > 0 ? (
              withdrawals.map((item, index) => {
                // FIX: Safely check if animation value exists
                const cardAnim = cardAnims[index] || new Animated.Value(1);
                
                return (
                  <Animated.View
                    key={item.id}
                    style={[
                      styles.historyCard,
                      {
                        opacity: cardAnim,
                        transform: [{
                          translateY: cardAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                          }),
                        }],
                      },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setSelectedWithdrawal(item)}
                    >
                      <View style={styles.cardHeader}>
                        <View>
                          <Text style={[styles.cardName, { fontSize: scaleFont(14) }]}>{item.name}</Text>
                          <Text style={[styles.cardMethod, { fontSize: scaleFont(11) }]}>{item.method}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                          <Icon name={getStatusIcon(item.status)} size={scaleSize(14)} color={getStatusColor(item.status)} />
                          <Text style={[styles.statusText, { fontSize: scaleFont(10), color: getStatusColor(item.status) }]}>
                            {getStatusText(item.status)}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.cardFooter}>
                        <Text style={[styles.cardAmount, { fontSize: scaleFont(16) }]}>
                          {item.amount.toLocaleString()} FCFA
                        </Text>
                        <Text style={[styles.cardDate, { fontSize: scaleFont(10) }]}>
                          {item.date || new Date(item.timestamp).toLocaleString('fr-FR')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </Animated.View>
                );
              })
            ) : (
              <View style={styles.emptyState}>
                <Icon name="history" size={scaleSize(48)} color="#ccc" />
                <Text style={styles.emptyStateText}>Aucun retrait pour le moment</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Confirmation Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Animated.View 
              style={[
                styles.modalContent,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                }
              ]}
            >
              <Icon name="warning" size={scaleSize(40)} color="#FF9800" />
              <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>Confirmation</Text>
              
              <View style={styles.modalDetails}>
                <Text style={[styles.modalText, { fontSize: scaleFont(14) }]}>
                  Montant: {parseFloat(amount).toLocaleString()} FCFA
                </Text>
                <Text style={[styles.modalText, { fontSize: scaleFont(14) }]}>
                  Méthode: {withdrawalMethods.find(m => m.id === selectedMethod)?.name}
                </Text>
                <Text style={[styles.modalText, { fontSize: scaleFont(14) }]}>
                  Frais: {withdrawalMethods.find(m => m.id === selectedMethod)?.fee} FCFA
                </Text>
                <Text style={[styles.modalText, { fontSize: scaleFont(14), fontWeight: 'bold' }]}>
                  Total: {parseFloat(amount) + (withdrawalMethods.find(m => m.id === selectedMethod)?.fee || 0)} FCFA
                </Text>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={[styles.modalButtonText, { fontSize: scaleFont(14) }]}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={confirmWithdrawal}
                >
                  <Text style={[styles.modalButtonText, { fontSize: scaleFont(14), color: '#fff' }]}>Confirmer</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
        </Modal>

        {/* Detail Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={!!selectedWithdrawal}
          onRequestClose={() => setSelectedWithdrawal(null)}
        >
          <View style={styles.modalOverlay}>
            <Animated.View 
              style={[
                styles.detailModal,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideUpAnim }],
                }
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>Détails du retrait</Text>
                <TouchableOpacity onPress={() => setSelectedWithdrawal(null)}>
                  <Icon name="close" size={scaleSize(24)} color="#666" />
                </TouchableOpacity>
              </View>

              {selectedWithdrawal && (
                <View style={styles.detailContent}>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Nom:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>{selectedWithdrawal.name}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Montant:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13), color: '#007AFF' }]}>
                      {selectedWithdrawal.amount.toLocaleString()} FCFA
                    </Text>
                  </View>
                  {/* <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Frais:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>
                      {selectedWithdrawal.fee || 0} FCFA
                    </Text>
                  </View> */}
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Méthode:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>{selectedWithdrawal.method}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Compte:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>{selectedWithdrawal.account}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Date:</Text>
                    <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>{selectedWithdrawal.date}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(13) }]}>Statut:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedWithdrawal.status) + '20' }]}>
                      <Icon name={getStatusIcon(selectedWithdrawal.status)} size={14} color={getStatusColor(selectedWithdrawal.status)} />
                      <Text style={[styles.statusText, { fontSize: scaleFont(11), color: getStatusColor(selectedWithdrawal.status) }]}>
                        {getStatusText(selectedWithdrawal.status)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </Animated.View>
          </View>
        </Modal>
      </SafeAreaView>
    </>
  );
};

// Add loading styles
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
    paddingHorizontal: responsiveHorizontal(16),
    paddingVertical: responsiveVertical(12),
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: responsiveHorizontal(4),
  },
  headerTitle: {
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    width: scaleSize(36),
    height: scaleSize(36),
    borderRadius: scaleSize(18),
    backgroundColor: 'rgba(0,122,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonActive: {
    backgroundColor: '#007AFF',
  },
  scrollContent: {
    paddingHorizontal: responsiveHorizontal(16),
    paddingBottom: responsiveVertical(20),
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: responsiveVertical(16),
    marginBottom: responsiveVertical(16),
    gap: responsiveHorizontal(8),
  },
  statCard: {
    flex: 1,
    padding: responsiveHorizontal(10),
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statNumber: {
    fontWeight: 'bold',
    marginTop: responsiveVertical(4),
  },
  statLabel: {
    color: '#666',
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: responsiveHorizontal(16),
    marginBottom: responsiveVertical(16),
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  formTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(12),
  },
  inputGroup: {
    marginBottom: responsiveVertical(12),
  },
  inputLabel: {
    color: '#666',
    marginBottom: responsiveVertical(4),
  },
  input: {
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: responsiveHorizontal(12),
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  methodsRow: {
    flexDirection: 'row',
    gap: responsiveHorizontal(8),
  },
  methodCard: {
    alignItems: 'center',
    padding: responsiveHorizontal(10),
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    minWidth: responsiveHorizontal(70),
  },
  selectedMethod: {
    borderColor: '#007AFF',
    backgroundColor: 'rgba(0,122,255,0.05)',
  },
  methodName: {
    color: '#666',
    marginTop: responsiveVertical(2),
    textAlign: 'center',
  },
  methodFee: {
    color: '#999',
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: responsiveVertical(12),
    gap: responsiveHorizontal(8),
  },
  processingText: {
    color: '#666',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    padding: responsiveVertical(12),
    borderRadius: 25,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  historyContainer: {
    marginTop: responsiveVertical(8),
  },
  historyTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: responsiveVertical(12),
  },
  historyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: responsiveVertical(8),
    padding: responsiveHorizontal(12),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(8),
  },
  cardName: {
    fontWeight: '600',
    color: '#333',
  },
  cardMethod: {
    color: '#999',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveHorizontal(6),
    paddingVertical: responsiveVertical(3),
    borderRadius: 10,
    gap: responsiveHorizontal(3),
  },
  statusText: {
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardAmount: {
    fontWeight: 'bold',
    color: '#333',
  },
  cardDate: {
    color: '#999',
  },
  emptyState: {
    alignItems: 'center',
    padding: responsiveVertical(30),
  },
  emptyStateText: {
    color: '#999',
    fontSize: scaleFont(14),
    marginTop: responsiveVertical(10),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: responsiveHorizontal(20),
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: responsiveHorizontal(20),
    width: '90%',
    maxWidth: 350,
    alignItems: 'center',
  },
  detailModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: responsiveHorizontal(20),
    width: '90%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: responsiveVertical(16),
  },
  modalTitle: {
    fontWeight: 'bold',
    color: '#333',
  },
  modalDetails: {
    width: '100%',
    marginVertical: responsiveVertical(16),
    gap: responsiveVertical(8),
  },
  modalText: {
    color: '#666',
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: responsiveHorizontal(12),
    width: '100%',
  },
  modalButton: {
    flex: 1,
    padding: responsiveVertical(12),
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
  },
  modalButtonText: {
    fontWeight: '600',
  },
  detailContent: {
    gap: responsiveVertical(10),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: responsiveVertical(6),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    color: '#666',
  },
  detailValue: {
    color: '#333',
    fontWeight: '500',
  },
});

export default WithdrawalPage;