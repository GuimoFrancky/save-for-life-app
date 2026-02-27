import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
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

// Responsive sizing
const scaleFont = (size) => Math.min(size, width * 0.06);
const scaleSize = (size) => Math.min(size, width * 0.1);

// Responsive spacing
const responsiveVertical = (size) => height * (size / 812);

const AdminPage = ({ navigation }) => {
  const [previewImage, setPreviewImage] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(true);

  // States for data from Firebase
  const [users, setUsers] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [formations, setFormations] = useState([]);
  const [aboutData, setAboutData] = useState(null);
  const [members, setMembers] = useState([]);

  // File upload states
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageUri, setSelectedImageUri] = useState(null);
  const [selectedImageBase64, setSelectedImageBase64] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Modal states
  const [formationModalVisible, setFormationModalVisible] = useState(false);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [memberModalVisible, setMemberModalVisible] = useState(false);
  const [editUserModalVisible, setEditUserModalVisible] = useState(false);

  // Form states
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalMode, setModalMode] = useState('view'); // 'view', 'edit', 'add'
  const [activeTab, setActiveTab] = useState('dashboard');

  // Form fields
  const [formationForm, setFormationForm] = useState({
    title: '',
    description: '',
    date: '',
    duration: '',
    price: '',
    instructor: '',
    image: ''
  });

  const [memberForm, setMemberForm] = useState({
    name: '',
    role: '',
    email: '',
    phone: '',
    image: ''
  });

  const [aboutForm, setAboutForm] = useState({
    mission: '',
    vision: '',
    history: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    image: ''
  });

  // User edit form state
  const [userEditForm, setUserEditForm] = useState({
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    contact: '',
    objective: '',
    duration: '',
    cityQuarter: '',
    activities: '',
    accountType: '',
    balance: 0,
    notifications: 0,
    status: 'active'
  });

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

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

    // Validate file size (max 2MB)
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
      
      alert('Succès', 'Image chargée avec succès');
      
    } catch (error) {
      console.error('Error handling file:', error);
      alert('Erreur', 'Erreur lors du traitement du fichier');
    } finally {
      setIsUploading(false);
    }
  };

  // Initialize Firebase and load data
  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        setIsInitialized(true);
        console.log('Firebase database is ready');
        
        // Load all data
        loadAllData();
      } catch (error) {
        console.error('Firebase initialization error:', error);
        alert('Erreur', 'Problème de connexion à la base de données');
      }
    };

    initializeFirebase();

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
    ]).start();
  }, []);

  // Load all data from Firebase
  const loadAllData = () => {
    setLoading(true);
    
    // Load users
    const usersRef = database().ref('/register');
    usersRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const usersList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setUsers(usersList);
      } else {
        setUsers([]);
      }
    });

    // Load withdrawals
    const withdrawalsRef = database().ref('/withdrawals');
    withdrawalsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const withdrawalsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setWithdrawals(withdrawalsList);
      } else {
        setWithdrawals([]);
      }
    });

    // Load deposits
    const depositsRef = database().ref('/deposits');
    depositsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const depositsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setDeposits(depositsList);
      } else {
        setDeposits([]);
      }
    });

    // Load formations
    const formationsRef = database().ref('/formations');
    formationsRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const formationsList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setFormations(formationsList);
      } else {
        setFormations([]);
      }
    });

    // Load about page data
    const aboutRef = database().ref('/about');
    aboutRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setAboutData(data);
        setAboutForm(data);
      }
    });

    // Load members
    const membersRef = database().ref('/members');
    membersRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const membersList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setMembers(membersList);
      } else {
        setMembers([]);
      }
      setLoading(false);
    });

    // Cleanup listeners on unmount
    return () => {
      usersRef.off();
      withdrawalsRef.off();
      depositsRef.off();
      formationsRef.off();
      aboutRef.off();
      membersRef.off();
    };
  };

  const generateId = () => {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  };

  // Stats calculation
  const stats = [
    { 
      title: 'Total Users', 
      value: users.length, 
      icon: 'people', 
      color: '#4CAF50', 
      trend: 12 
    },
    { 
      title: 'Total Deposits', 
      value: deposits.reduce((sum, d) => sum + (d.amount || 0), 0), 
      icon: 'arrow-downward', 
      color: '#2196F3', 
      trend: 8 
    },
    { 
      title: 'Total Withdrawals', 
      value: withdrawals.reduce((sum, w) => sum + (w.amount || 0), 0), 
      icon: 'arrow-upward', 
      color: '#FF9800', 
      trend: 5 
    },
    { 
      title: 'Total Formations', 
      value: formations.length, 
      icon: 'school', 
      color: '#9C27B0', 
      trend: 3 
    },
  ];

  // Handle Add Formation
  const handleAddFormation = () => {
    setSelectedItem(null);
    setModalMode('add');
    setFormationForm({
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      duration: '',
      price: '',
      instructor: '',
      image: ''
    });
    setSelectedImage(null);
    setSelectedImageUri(null);
    setSelectedImageBase64(null);
    setFormationModalVisible(true);
  };

  // Handle Edit Formation
  const handleEditFormation = (item) => {
    setSelectedItem(item);
    setModalMode('edit');
    setFormationForm({
      title: item.title || '',
      description: item.description || '',
      date: item.date || new Date().toISOString().split('T')[0],
      duration: item.duration || '',
      price: item.price || '',
      instructor: item.instructor || '',
      image: item.image || ''
    });
    setSelectedImageBase64(item.image || null);
    setSelectedImageUri(item.image || null);
    setFormationModalVisible(true);
  };

  // Handle View Formation
  const handleViewFormation = (item) => {
    setSelectedItem(item);
    setModalMode('view');
    setFormationForm({
      title: item.title || '',
      description: item.description || '',
      date: item.date || '',
      duration: item.duration || '',
      price: item.price || '',
      instructor: item.instructor || '',
      image: item.image || ''
    });
    setSelectedImageUri(item.image || null);
    setFormationModalVisible(true);
  };

  // Handle Save Formation
  const handleSaveFormation = async () => {
    try {
      if (!formationForm.title || !formationForm.description) {
        alert('Erreur', 'Veuillez remplir les champs obligatoires');
        return;
      }

      const formationData = {
        ...formationForm,
        price: parseFloat(formationForm.price) || 0,
        image: selectedImageBase64 || formationForm.image,
        updatedAt: database.ServerValue.TIMESTAMP
      };

      if (modalMode === 'add') {
        const newId = generateId();
        await database().ref(`/formations/${newId}`).set({
          id: newId,
          ...formationData,
          createdAt: database.ServerValue.TIMESTAMP
        });
        alert('Succès', 'Formation ajoutée avec succès');
      } else if (modalMode === 'edit' && selectedItem) {
        await database().ref(`/formations/${selectedItem.id}`).update(formationData);
        alert('Succès', 'Formation modifiée avec succès');
      }
      
      setFormationModalVisible(false);
      resetForms();
    } catch (error) {
      console.error('Save formation error:', error);
      alert('Erreur', 'Impossible d\'enregistrer la formation');
    }
  };

  // Handle Delete Formation
  const handleDeleteFormation = (id) => {
    alert(
      'Confirmer la suppression',
      [
       
        {
         
          onPress: async () => {
            try {
              await database().ref(`/formations/${id}`).remove();
              alert( 'Formation supprimée avec succès');
            } catch (error) {
              console.error('Delete error:', error);
              alert('Erreur', 'Impossible de supprimer la formation');
            }
          }
        }
      ]
    );
  };

  // Handle Edit About
  const handleEditAbout = () => {
    setModalMode('edit');
    setAboutForm({
      mission: aboutData?.mission || '',
      vision: aboutData?.vision || '',
      history: aboutData?.history || '',
      contactEmail: aboutData?.contactEmail || '',
      contactPhone: aboutData?.contactPhone || '',
      address: aboutData?.address || '',
      image: aboutData?.image || ''
    });
    setSelectedImageBase64(aboutData?.image || null);
    setSelectedImageUri(aboutData?.image || null);
    setAboutModalVisible(true);
  };

  // Handle Save About
  const handleSaveAbout = async () => {
    try {
      const aboutDataToSave = {
        mission: aboutForm.mission,
        vision: aboutForm.vision,
        history: aboutForm.history,
        contactEmail: aboutForm.contactEmail,
        contactPhone: aboutForm.contactPhone,
        address: aboutForm.address,
        image: selectedImageBase64 || aboutForm.image,
        updatedAt: database.ServerValue.TIMESTAMP
      };

      await database().ref('/about').set(aboutDataToSave);
      
      alert('Succès', 'Page À propos mise à jour avec succès');
      setAboutModalVisible(false);
      resetForms();
    } catch (error) {
      console.error('Save about error:', error);
      alert('Erreur', 'Impossible de sauvegarder les modifications');
    }
  };

  // Handle Add Member
  const handleAddMember = () => {
    setSelectedItem(null);
    setModalMode('add');
    setMemberForm({
      name: '',
      role: '',
      email: '',
      phone: '',
      image: ''
    });
    setSelectedImage(null);
    setSelectedImageUri(null);
    setSelectedImageBase64(null);
    setMemberModalVisible(true);
  };

  // Handle Edit Member
  const handleEditMember = (item) => {
    setSelectedItem(item);
    setModalMode('edit');
    setMemberForm({
      name: item.name || '',
      role: item.role || '',
      email: item.email || '',
      phone: item.phone || '',
      image: item.image || ''
    });
    setSelectedImageBase64(item.image || null);
    setSelectedImageUri(item.image || null);
    setMemberModalVisible(true);
  };

  // Handle Save Member
  const handleSaveMember = async () => {
    try {
      if (!memberForm.name) {
        alert('Erreur', 'Veuillez remplir le nom du membre');
        return;
      }

      const memberData = {
        ...memberForm,
        image: selectedImageBase64 || memberForm.image,
        updatedAt: database.ServerValue.TIMESTAMP
      };

      if (modalMode === 'add') {
        const newId = generateId();
        await database().ref(`/members/${newId}`).set({
          id: newId,
          ...memberData,
          createdAt: database.ServerValue.TIMESTAMP
        });
        alert('Succès', 'Membre ajouté avec succès');
      } else if (modalMode === 'edit' && selectedItem) {
        await database().ref(`/members/${selectedItem.id}`).update(memberData);
        alert('Succès', 'Membre modifié avec succès');
      }
      
      setMemberModalVisible(false);
      resetForms();
    } catch (error) {
      console.error('Save member error:', error);
      alert('Erreur', 'Impossible d\'enregistrer le membre');
    }
  };

  // Handle Delete Member
  const handleDeleteMember = (id) => {
    alert(
      'Confirmer la suppression',
      'Êtes-vous sûr de vouloir supprimer ce membre ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database().ref(`/members/${id}`).remove();
              alert('Succès', 'Membre supprimé avec succès');
            } catch (error) {
              console.error('Delete error:', error);
              alert('Erreur', 'Impossible de supprimer le membre');
            }
          }
        }
      ]
    );
  };

  // Handle Edit User
  const handleEditUser = (user) => {
    setSelectedItem(user);
    setModalMode('edit');
    setUserEditForm({
      id: user.id || '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      contact: user.contact || '',
      objective: user.objective || '',
      duration: user.duration || '',
      cityQuarter: user.cityQuarter || '',
      activities: user.activities || '',
      accountType: user.accountType || 'standard',
      balance: user.balance || 0,
      notifications: user.notifications || 0,
      status: user.status || 'active'
    });
    setEditUserModalVisible(true);
  };

  // Handle Save User
  const handleSaveUser = async () => {
    try {
      if (!userEditForm.firstName || !userEditForm.lastName) {
        alert('Erreur', 'Veuillez remplir le nom et prénom');
        return;
      }

      const userData = {
        firstName: userEditForm.firstName,
        lastName: userEditForm.lastName,
        email: userEditForm.email,
        contact: userEditForm.contact,
        objective: userEditForm.objective,
        duration: userEditForm.duration,
        cityQuarter: userEditForm.cityQuarter,
        activities: userEditForm.activities,
        accountType: userEditForm.accountType,
        balance: parseFloat(userEditForm.balance) || 0,
        notifications: parseInt(userEditForm.notifications) || 0,
        status: userEditForm.status,
        updatedAt: database.ServerValue.TIMESTAMP,
        fullName: `${userEditForm.firstName} ${userEditForm.lastName}`.trim()
      };

      await database().ref(`/register/${userEditForm.id}`).update(userData);
      
      alert('Succès', 'Utilisateur modifié avec succès');
      setEditUserModalVisible(false);
      resetForms();
    } catch (error) {
      console.error('Save user error:', error);
      alert('Erreur', 'Impossible de modifier l\'utilisateur');
    }
  };

  // Handle Delete User
  const handleDeleteUser = (id) => {
    alert(
      'Confirmer la suppression',
      'Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database().ref(`/register/${id}`).remove();
              alert('Succès', 'Utilisateur supprimé avec succès');
            } catch (error) {
              console.error('Delete error:', error);
              alert('Erreur', 'Impossible de supprimer l\'utilisateur');
            }
          }
        }
      ]
    );
  };

  // Handle Update Status (for withdrawals/deposits)
  const handleUpdateStatus = async (id, type, newStatus) => {
    try {
      const ref = type === 'withdrawal' 
        ? database().ref(`/withdrawals/${id}`)
        : database().ref(`/deposits/${id}`);
      
      await ref.update({ 
        status: newStatus,
        updatedAt: database.ServerValue.TIMESTAMP,
        reviewedAt: new Date().toISOString()
      });
      
      alert('Succès', `Statut mis à jour: ${newStatus === 'approved' ? 'Approuvé' : newStatus === 'rejected' ? 'Rejeté' : newStatus}`);
    } catch (error) {
      console.error('Update status error:', error);
      alert('Erreur', 'Impossible de mettre à jour le statut');
    }
  };

  const resetForms = () => {
    setFormationForm({ title: '', description: '', date: '', duration: '', price: '', instructor: '', image: '' });
    setMemberForm({ name: '', role: '', email: '', phone: '', image: '' });
    setAboutForm({ mission: '', vision: '', history: '', contactEmail: '', contactPhone: '', address: '', image: '' });
    setUserEditForm({
      id: '', firstName: '', lastName: '', email: '', contact: '', objective: '',
      duration: '', cityQuarter: '', activities: '', accountType: 'standard', balance: 0, notifications: 0, status: 'active'
    });
    setSelectedImage(null);
    setSelectedImageUri(null);
    setSelectedImageBase64(null);
    setSelectedItem(null);
  };

  // Render table component
  const renderTable = (data, columns, type) => (
    <View style={styles.tableContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={styles.tableHeader}>
            {columns.map((col, index) => (
              <Text key={index} style={[styles.tableHeaderCell, { width: col.key === 'actions' ? 200 : 120 }]}>
                {col.label}
              </Text>
            ))}
          </View>
          {data.length > 0 ? (
            data.map((item) => (
              <View key={item.id} style={styles.tableRow}>
                {columns.map((col, index) => {
                  if (col.key === 'actions') {
                    return (
                      <View key={index} style={[styles.actionCell, { width: 200 }]}>
                        <TouchableOpacity 
                          onPress={() => {
                            if (type === 'formation') handleViewFormation(item);
                            else if (type === 'member') alert('Détails', JSON.stringify(item, null, 2));
                            else if (type === 'user') alert('Détails', JSON.stringify(item, null, 2));
                          }} 
                          style={styles.actionButton}
                        >
                          <Icon name="visibility" size={20} color="#4CAF50" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                          onPress={() => {
                            if (type === 'formation') handleEditFormation(item);
                            else if (type === 'member') handleEditMember(item);
                            else if (type === 'user') handleEditUser(item);
                          }} 
                          style={styles.actionButton}
                        >
                          <Icon name="edit" size={20} color="#2196F3" />
                        </TouchableOpacity>
                        {(type === 'withdrawal' || type === 'deposit') && item.status === 'pending' && (
                          <>
                            <TouchableOpacity 
                              onPress={() => handleUpdateStatus(item.id, type, 'approved')} 
                              style={styles.actionButton}
                            >
                              <Icon name="check-circle" size={20} color="#4CAF50" />
                            </TouchableOpacity>
                            <TouchableOpacity 
                              onPress={() => handleUpdateStatus(item.id, type, 'rejected')} 
                              style={styles.actionButton}
                            >
                              <Icon name="cancel" size={20} color="#F44336" />
                            </TouchableOpacity>
                          </>
                        )}
                        <TouchableOpacity 
                          onPress={() => {
                            if (type === 'formation') handleDeleteFormation(item.id);
                            else if (type === 'member') handleDeleteMember(item.id);
                            else if (type === 'user') handleDeleteUser(item.id);
                          }} 
                          style={styles.actionButton}
                        >
                          <Icon name="delete" size={20} color="#F44336" />
                        </TouchableOpacity>
                      </View>
                    );
                  }
                  if (col.key === 'status') {
                    const statusColors = {
                      pending: '#FF9800',
                      approved: '#4CAF50',
                      rejected: '#F44336',
                      active: '#4CAF50',
                      inactive: '#999',
                    };
                    return (
                      <View key={index} style={[styles.statusBadge, { backgroundColor: statusColors[item[col.key]] + '20', width: 120 }]}>
                        <Text style={[styles.statusText, { color: statusColors[item[col.key]] }]}>
                          {item[col.key]}
                        </Text>
                      </View>
                    );
                  }
                  if (col.key === 'image' || col.key === 'proofImage') {
                    return (
                      <TouchableOpacity 
                        key={index} 
                        style={{ width: 120, padding: 5, alignItems: 'center' }} 
                        onPress={() => {
                          if (item[col.key]) {
                            setPreviewImage(item[col.key]);
                          }
                        }}
                      >
                        {item[col.key] ? (
                          <Image 
                            source={{ uri: item[col.key] }} 
                            style={styles.tableProofImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <Text style={styles.noImageText}>Pas d'image</Text>
                        )}
                      </TouchableOpacity>
                    );
                  }
                  if (col.key === 'amount' || col.key === 'price' || col.key === 'balance') {
                    return (
                      <Text key={index} style={[styles.tableCell, { width: 120 }]}>
                        {item[col.key]?.toLocaleString()} {col.key === 'balance' ? '' : 'FCFA'}
                      </Text>
                    );
                  }
                  return (
                    <Text key={index} style={[styles.tableCell, { width: 120 }]}>
                      {item[col.key]?.toString()?.substring(0, 20) || '-'}
                      {item[col.key]?.toString()?.length > 20 ? '...' : ''}
                    </Text>
                  );
                })}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Aucune donnée disponible</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );

  if (loading) {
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
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.headerLeft}>
            <Icon name="admin-panel-settings" size={scaleSize(32)} color="#007AFF" />
            <Text style={[styles.headerTitle, { fontSize: scaleFont(24) }]}>Admin Dashboard</Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            <Icon name="account-circle" size={scaleSize(40)} color="#007AFF" />
          </TouchableOpacity>
        </Animated.View>

        {/* Navigation Tabs */}
        <View style={styles.tabContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['dashboard', 'users', 'withdrawals', 'deposits', 'formations', 'members', 'about'].map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <View>
              {/* Stats Cards */}
              <View style={styles.statsGrid}>
                {stats.map((stat, index) => (
                  <Animated.View
                    key={index}
                    style={[
                      styles.statCard,
                      {
                        opacity: fadeAnim,
                        transform: [{
                          translateY: fadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [50, 0]
                          })
                        }],
                        borderLeftColor: stat.color,
                      }
                    ]}
                  >
                    <View style={styles.statHeader}>
                      <Icon name={stat.icon} size={scaleSize(30)} color={stat.color} />
                      <View style={[styles.trendBadge, { backgroundColor: stat.trend > 0 ? '#4CAF5020' : '#F4433620' }]}>
                        <Text style={[styles.trendText, { color: stat.trend > 0 ? '#4CAF50' : '#F44336' }]}>
                          {stat.trend > 0 ? '+' : ''}{stat.trend}%
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.statValue, { fontSize: scaleFont(28) }]}>{stat.value.toLocaleString()}</Text>
                    <Text style={[styles.statTitle, { fontSize: scaleFont(14) }]}>{stat.title}</Text>
                  </Animated.View>
                ))}
              </View>

              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Actions Rapides</Text>
                <View style={styles.actionGrid}>
                  <TouchableOpacity style={styles.actionCard} onPress={handleAddFormation}>
                    <Icon name="school" size={scaleSize(30)} color="#007AFF" />
                    <Text style={styles.actionCardText}>Ajouter Formation</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionCard} onPress={handleAddMember}>
                    <Icon name="people" size={scaleSize(30)} color="#4CAF50" />
                    <Text style={styles.actionCardText}>Ajouter Membre</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionCard} onPress={handleEditAbout}>
                    <Icon name="info" size={scaleSize(30)} color="#FF9800" />
                    <Text style={styles.actionCardText}>Modifier À Propos</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Recent Activity */}
              <View style={styles.recentActivity}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Activités Récentes</Text>
                {withdrawals.slice(0, 3).map((item) => (
                  <View key={item.id} style={styles.activityItem}>
                    <Icon name="payment" size={20} color="#666" />
                    <View style={styles.activityInfo}>
                      <Text style={styles.activityText}>
                        {item.name || 'Utilisateur'} - Demande de retrait
                      </Text>
                      <Text style={styles.activityDate}>{item.date || item.createdAt}</Text>
                    </View>
                    <View style={[styles.statusBadge, { 
                      backgroundColor: 
                        item.status === 'approved' ? '#4CAF5020' : 
                        item.status === 'rejected' ? '#F4433620' : '#FF980020'
                    }]}>
                      <Text style={[styles.statusText, { 
                        color:
                          item.status === 'approved' ? '#4CAF50' :
                          item.status === 'rejected' ? '#F44336' : '#FF9800'
                      }]}>{item.status || 'pending'}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <View style={styles.tabContent}>
              <View style={styles.tabHeader}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Gestion des Utilisateurs</Text>
              </View>
              {renderTable(
                users,
                [
                  { key: 'firstName', label: 'Prénom' },
                  { key: 'lastName', label: 'Nom' },
                  { key: 'contact', label: 'Contact' },
                  { key: 'objective', label: 'Objectif' },
                  { key: 'duration', label: 'Durée' },
                  { key: 'cityQuarter', label: 'Ville' },
                  { key: 'activities', label: 'Activités' },
                  { key: 'accountType', label: 'Type' },
                  { key: 'balance', label: 'Solde' },
                  { key: 'status', label: 'Statut' },
                  { key: 'actions', label: 'Actions' },
                ],
                'user'
              )}
            </View>
          )}

          {/* Withdrawals Tab */}
          {activeTab === 'withdrawals' && (
            <View style={styles.tabContent}>
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Demandes de Retrait</Text>
              {renderTable(
                withdrawals,
                [
                  { key: 'name', label: 'Utilisateur' },
                  { key: 'amount', label: 'Montant' },
                  { key: 'method', label: 'Méthode' },
                  { key: 'account', label: 'Compte' },
                  { key: 'date', label: 'Date' },
                  { key: 'status', label: 'Statut' },
                  { key: 'actions', label: 'Actions' },
                ],
                'withdrawal'
              )}
            </View>
          )}

          {/* Deposits Tab */}
          {activeTab === 'deposits' && (
            <View style={styles.tabContent}>
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Dépôts Effectués</Text>
              {renderTable(
                deposits,
                [
                  { key: 'name', label: 'Utilisateur' },
                  { key: 'amount', label: 'Montant' },
                  { key: 'date', label: 'Date' },
                  { key: 'proofImage', label: 'Image' },
                  { key: 'status', label: 'Statut' },
                  { key: 'actions', label: 'Actions' },
                ],
                'deposit'
              )}
            </View>
          )}

          {/* Formations Tab */}
          {activeTab === 'formations' && (
            <View style={styles.tabContent}>
              <View style={styles.tabHeader}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Gestion des Formations</Text>
                <TouchableOpacity style={styles.addButton} onPress={handleAddFormation}>
                  <Icon name="add" size={24} color="#fff" />
                  <Text style={styles.addButtonText}>Nouvelle Formation</Text>
                </TouchableOpacity>
              </View>
              {renderTable(
                formations,
                [
                  { key: 'title', label: 'Titre' },
                  { key: 'description', label: 'Description' },
                  { key: 'date', label: 'Date' },
                  { key: 'duration', label: 'Durée' },
                  { key: 'price', label: 'Prix' },
                  { key: 'instructor', label: 'Formateur' },
                  { key: 'image', label: 'Image' },
                  { key: 'actions', label: 'Actions' },
                ],
                'formation'
              )}
            </View>
          )}

          {/* Members Tab */}
          {activeTab === 'members' && (
            <View style={styles.tabContent}>
              <View style={styles.tabHeader}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Gestion des Membres</Text>
                <TouchableOpacity style={styles.addButton} onPress={handleAddMember}>
                  <Icon name="add" size={24} color="#fff" />
                  <Text style={styles.addButtonText}>Nouveau Membre</Text>
                </TouchableOpacity>
              </View>
              {renderTable(
                members,
                [
                  { key: 'name', label: 'Nom' },
                  { key: 'role', label: 'Rôle' },
                  { key: 'email', label: 'Email' },
                  { key: 'phone', label: 'Téléphone' },
                  { key: 'image', label: 'Image' },
                  { key: 'actions', label: 'Actions' },
                ],
                'member'
              )}
            </View>
          )}

          {/* About Tab */}
          {activeTab === 'about' && (
            <View style={styles.tabContent}>
              <View style={styles.tabHeader}>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>Page À Propos</Text>
                <TouchableOpacity style={styles.editButton} onPress={handleEditAbout}>
                  <Icon name="edit" size={20} color="#fff" />
                  <Text style={styles.editButtonText}>Modifier</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.aboutContainer}>
                {aboutData ? (
                  <>
                    {aboutData.image && (
                      <View style={styles.aboutImageContainer}>
                        <Image source={{ uri: aboutData.image }} style={styles.aboutImage} resizeMode="cover" />
                        <TouchableOpacity 
                          style={styles.imageEditOverlay}
                          onPress={() => setPreviewImage(aboutData.image)}
                        >
                          <Icon name="zoom-in" size={24} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    <View style={styles.aboutContent}>
                      <View style={styles.aboutSection}>
                        <View style={styles.aboutSectionHeader}>
                          <Icon name="flag" size={20} color="#007AFF" />
                          <Text style={styles.aboutSectionTitle}>Notre Mission</Text>
                        </View>
                        <Text style={styles.aboutText}>{aboutData.mission || 'Non définie'}</Text>
                      </View>

                      <View style={styles.aboutSection}>
                        <View style={styles.aboutSectionHeader}>
                          <Icon name="visibility" size={20} color="#4CAF50" />
                          <Text style={styles.aboutSectionTitle}>Notre Vision</Text>
                        </View>
                        <Text style={styles.aboutText}>{aboutData.vision || 'Non définie'}</Text>
                      </View>

                      <View style={styles.aboutSection}>
                        <View style={styles.aboutSectionHeader}>
                          <Icon name="history" size={20} color="#FF9800" />
                          <Text style={styles.aboutSectionTitle}>Notre Histoire</Text>
                        </View>
                        <Text style={styles.aboutText}>{aboutData.history || 'Non définie'}</Text>
                      </View>

                      <View style={styles.aboutSection}>
                        <View style={styles.aboutSectionHeader}>
                          <Icon name="contact-mail" size={20} color="#9C27B0" />
                          <Text style={styles.aboutSectionTitle}>Contact</Text>
                        </View>
                        
                        <View style={styles.contactInfo}>
                          <View style={styles.contactRow}>
                            <Icon name="email" size={16} color="#666" />
                            <Text style={styles.contactText}>{aboutData.contactEmail || 'Non défini'}</Text>
                          </View>
                          
                          <View style={styles.contactRow}>
                            <Icon name="phone" size={16} color="#666" />
                            <Text style={styles.contactText}>{aboutData.contactPhone || 'Non défini'}</Text>
                          </View>
                          
                          <View style={styles.contactRow}>
                            <Icon name="location-on" size={16} color="#666" />
                            <Text style={styles.contactText}>{aboutData.address || 'Non définie'}</Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.aboutFooter}>
                        <Text style={styles.lastUpdated}>
                          Dernière mise à jour: {aboutData.updatedAt ? new Date(aboutData.updatedAt).toLocaleDateString() : 'Inconnue'}
                        </Text>
                      </View>
                    </View>
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <Icon name="info" size={50} color="#ccc" />
                    <Text style={styles.emptyStateText}>Aucune information disponible</Text>
                    <TouchableOpacity style={styles.addButton} onPress={handleEditAbout}>
                      <Icon name="add" size={20} color="#fff" />
                      <Text style={styles.addButtonText}>Ajouter des informations</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Formation Modal */}
        <Modal visible={formationModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {modalMode === 'add' ? 'Ajouter une Formation' : 
                   modalMode === 'edit' ? 'Modifier la Formation' : 'Détails de la Formation'}
                </Text>
                <TouchableOpacity onPress={() => setFormationModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView>
                <TextInput
                  style={styles.input}
                  placeholder="Titre de la formation"
                  value={formationForm.title}
                  onChangeText={(text) => setFormationForm({ ...formationForm, title: text })}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Description"
                  value={formationForm.description}
                  onChangeText={(text) => setFormationForm({ ...formationForm, description: text })}
                  multiline
                  numberOfLines={4}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Date (YYYY-MM-DD)"
                  value={formationForm.date}
                  onChangeText={(text) => setFormationForm({ ...formationForm, date: text })}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Durée (ex: 2 heures)"
                  value={formationForm.duration}
                  onChangeText={(text) => setFormationForm({ ...formationForm, duration: text })}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Prix (FCFA)"
                  value={formationForm.price?.toString()}
                  onChangeText={(text) => setFormationForm({ ...formationForm, price: text })}
                  keyboardType="numeric"
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Formateur"
                  value={formationForm.instructor}
                  onChangeText={(text) => setFormationForm({ ...formationForm, instructor: text })}
                  editable={modalMode !== 'view'}
                />

                {modalMode !== 'view' && (
                  <>
                    <View style={styles.imagePickerContainer}>
                      <Text style={[styles.inputLabel]}>Image de la formation</Text>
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

                      {isUploading && (
                        <View style={styles.uploadProgress}>
                          <ActivityIndicator size="small" color="#007AFF" />
                          <Text style={styles.progressText}>Conversion de l'image...</Text>
                        </View>
                      )}
                    </View>

                    <TouchableOpacity style={styles.saveButton} onPress={handleSaveFormation}>
                      <Text style={styles.saveButtonText}>Enregistrer</Text>
                    </TouchableOpacity>
                  </>
                )}

                {modalMode === 'view' && formationForm.image && (
                  <View style={styles.imagePreviewContainer}>
                    <Image source={{ uri: formationForm.image }} style={styles.imagePreview} resizeMode="cover" />
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Member Modal */}
        <Modal visible={memberModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {modalMode === 'add' ? 'Ajouter un Membre' : 
                   modalMode === 'edit' ? 'Modifier le Membre' : 'Détails du Membre'}
                </Text>
                <TouchableOpacity onPress={() => setMemberModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView>
                <TextInput
                  style={styles.input}
                  placeholder="Nom du membre"
                  value={memberForm.name}
                  onChangeText={(text) => setMemberForm({ ...memberForm, name: text })}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Rôle"
                  value={memberForm.role}
                  onChangeText={(text) => setMemberForm({ ...memberForm, role: text })}
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  value={memberForm.email}
                  onChangeText={(text) => setMemberForm({ ...memberForm, email: text })}
                  keyboardType="email-address"
                  editable={modalMode !== 'view'}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Téléphone"
                  value={memberForm.phone}
                  onChangeText={(text) => setMemberForm({ ...memberForm, phone: text })}
                  keyboardType="phone-pad"
                  editable={modalMode !== 'view'}
                />

                {modalMode !== 'view' && (
                  <>
                    <View style={styles.imagePickerContainer}>
                      <Text style={[styles.inputLabel]}>Photo du membre</Text>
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

                      {isUploading && (
                        <View style={styles.uploadProgress}>
                          <ActivityIndicator size="small" color="#007AFF" />
                          <Text style={styles.progressText}>Conversion de l'image...</Text>
                        </View>
                      )}
                    </View>

                    <TouchableOpacity style={styles.saveButton} onPress={handleSaveMember}>
                      <Text style={styles.saveButtonText}>Enregistrer</Text>
                    </TouchableOpacity>
                  </>
                )}

                {modalMode === 'view' && memberForm.image && (
                  <View style={styles.imagePreviewContainer}>
                    <Image source={{ uri: memberForm.image }} style={styles.imagePreview} resizeMode="cover" />
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Edit User Modal */}
        <Modal visible={editUserModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Modifier l'Utilisateur</Text>
                <TouchableOpacity onPress={() => setEditUserModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView>
                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Informations Personnelles</Text>
                  
                  <TextInput
                    style={styles.input}
                    placeholder="Prénom"
                    value={userEditForm.firstName}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, firstName: text })}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Nom"
                    value={userEditForm.lastName}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, lastName: text })}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Téléphone"
                    value={userEditForm.contact}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, contact: text })}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Objectifs et Localisation</Text>
                  
                  <TextInput
                    style={styles.input}
                    placeholder="Objectif"
                    value={userEditForm.objective}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, objective: text })}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Durée"
                    value={userEditForm.duration}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, duration: text })}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Ville/Quartier"
                    value={userEditForm.cityQuarter}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, cityQuarter: text })}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Activités"
                    value={userEditForm.activities}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, activities: text })}
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Compte et Statut</Text>
                  
                  <View style={styles.pickerContainer}>
                    <Text style={styles.pickerLabel}>Type de compte</Text>
                    <View style={styles.pickerOptions}>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.accountType === 'standard' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, accountType: 'standard' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.accountType === 'standard' && styles.pickerOptionTextSelected]}>Standard</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.accountType === 'premium' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, accountType: 'premium' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.accountType === 'premium' && styles.pickerOptionTextSelected]}>Premium</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.accountType === 'vip' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, accountType: 'vip' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.accountType === 'vip' && styles.pickerOptionTextSelected]}>VIP</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.pickerContainer}>
                    <Text style={styles.pickerLabel}>Statut</Text>
                    <View style={styles.pickerOptions}>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.status === 'active' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, status: 'active' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.status === 'active' && styles.pickerOptionTextSelected]}>Actif</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.status === 'inactive' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, status: 'inactive' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.status === 'inactive' && styles.pickerOptionTextSelected]}>Inactif</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, userEditForm.status === 'blocked' && styles.pickerOptionSelected]}
                        onPress={() => setUserEditForm({ ...userEditForm, status: 'blocked' })}
                      >
                        <Text style={[styles.pickerOptionText, userEditForm.status === 'blocked' && styles.pickerOptionTextSelected]}>Bloqué</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder="Solde (FCFA)"
                    value={userEditForm.balance?.toString()}
                    onChangeText={(text) => setUserEditForm({ ...userEditForm, balance: text })}
                    keyboardType="numeric"
                  />
                </View>

                <TouchableOpacity style={styles.saveButton} onPress={handleSaveUser}>
                  <Text style={styles.saveButtonText}>Enregistrer les modifications</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* About Modal */}
        <Modal visible={aboutModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: height * 0.9 }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Modifier la Page À Propos</Text>
                <TouchableOpacity onPress={() => setAboutModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Mission & Vision</Text>
                  
                  <Text style={styles.inputLabel}>Mission</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Décrivez la mission de l'organisation"
                    value={aboutForm.mission}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, mission: text })}
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.inputLabel}>Vision</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Décrivez la vision de l'organisation"
                    value={aboutForm.vision}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, vision: text })}
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.inputLabel}>Histoire</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Racontez l'histoire de l'organisation"
                    value={aboutForm.history}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, history: text })}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Informations de Contact</Text>
                  
                  <Text style={styles.inputLabel}>Email</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="contact@exemple.com"
                    value={aboutForm.contactEmail}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, contactEmail: text })}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />

                  <Text style={styles.inputLabel}>Téléphone</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="+237 600 000 000"
                    value={aboutForm.contactPhone}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, contactPhone: text })}
                    keyboardType="phone-pad"
                  />

                  <Text style={styles.inputLabel}>Adresse</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Adresse complète"
                    value={aboutForm.address}
                    onChangeText={(text) => setAboutForm({ ...aboutForm, address: text })}
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Image de Couverture</Text>
                  
                  <View style={styles.imagePickerContainer}>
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
                          {selectedImage ? selectedImage.name : 'Choisir une image de couverture'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {(selectedImageUri || aboutForm.image) && (
                      <View style={styles.imagePreviewContainer}>
                        <Image 
                          source={{ uri: selectedImageUri || aboutForm.image }} 
                          style={styles.imagePreview}
                          resizeMode="cover"
                        />
                        <TouchableOpacity 
                          style={styles.removeImageButton}
                          onPress={() => {
                            setSelectedImage(null);
                            setSelectedImageUri(null);
                            setSelectedImageBase64(null);
                            setAboutForm({ ...aboutForm, image: '' });
                            if (fileInputRef.current) {
                              fileInputRef.current.value = '';
                            }
                          }}
                        >
                          <Icon name="close" size={20} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    )}

                    {isUploading && (
                      <View style={styles.uploadProgress}>
                        <ActivityIndicator size="small" color="#007AFF" />
                        <Text style={styles.progressText}>Conversion de l'image...</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.cancelButton]} 
                    onPress={() => setAboutModalVisible(false)}
                  >
                    <Text style={styles.cancelButtonText}>Annuler</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.saveButton]} 
                    onPress={handleSaveAbout}
                  >
                    <Text style={styles.saveButtonText}>Enregistrer</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Preview Image Modal */}
        {previewImage && (
          <Modal
            visible={!!previewImage}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setPreviewImage(null)}
          >
            <TouchableOpacity 
              style={styles.previewOverlay}
              activeOpacity={1}
              onPress={() => setPreviewImage(null)}
            >
              <View style={styles.previewContainer}>
                <Image 
                  source={{ uri: previewImage }} 
                  style={styles.previewImage}
                  resizeMode="contain"
                />
                <TouchableOpacity 
                  style={styles.previewCloseButton}
                  onPress={() => setPreviewImage(null)}
                >
                  <Icon name="close" size={30} color="#fff" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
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
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewContainer: {
    width: width * 0.9,
    height: height * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  previewCloseButton: {
    position: 'absolute',
    top: -40,
    right: 0,
    padding: 10,
  },
  tableProofImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  noImageText: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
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
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontWeight: 'bold',
    color: '#333',
  },
  profileButton: {
    padding: 5,
  },
  tabContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 10,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#fff',
  },
  scrollContent: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  trendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  statTitle: {
    color: '#666',
  },
  quickActions: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionCardText: {
    marginTop: 8,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  recentActivity: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },
  activityText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  activityDate: {
    fontSize: 12,
    color: '#999',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  tabContent: {
    flex: 1,
  },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  addButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignItems: 'center',
    gap: 5,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#555',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  tableCell: {
    fontSize: 12,
    color: '#666',
  },
  actionCell: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    padding: 5,
  },
  emptyState: {
    padding: 30,
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#999',
    fontSize: 14,
  },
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
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 14,
    color: '#333',
  },
  inputLabel: {
    marginBottom: 5,
    color: '#666',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginVertical: 20,
  },
  aboutContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  aboutImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 15,
  },
  aboutText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 10,
    lineHeight: 20,
  },
  aboutLabel: {
    fontWeight: 'bold',
    color: '#007AFF',
  },
  // File upload styles
  imagePickerContainer: {
    marginBottom: 20,
  },
  fileInputWrapper: {
    position: 'relative',
    marginTop: 10,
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
    padding: 15,
    backgroundColor: '#f0f8ff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    gap: 10,
  },
  customFileButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  imagePreviewContainer: {
    position: 'relative',
    marginTop: 15,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 150,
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
    marginTop: 10,
    gap: 10,
  },
  progressText: {
    color: '#666',
    fontSize: 14,
  },
  // New styles for user edit modal
  formSection: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 15,
  },
  pickerContainer: {
    marginBottom: 15,
  },
  pickerLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  pickerOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  pickerOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  pickerOptionSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  pickerOptionText: {
    fontSize: 13,
    color: '#666',
  },
  pickerOptionTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
  // About tab styles
  editButton: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignItems: 'center',
    gap: 5,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  aboutImageContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    marginBottom: 20,
  },
  imageEditOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  aboutContent: {
    padding: 5,
  },
  aboutSection: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
  },
  aboutSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  aboutSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  contactInfo: {
    marginTop: 5,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  aboutFooter: {
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    alignItems: 'center',
  },
  lastUpdated: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  // Modal actions
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 20,
    marginBottom: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default AdminPage;