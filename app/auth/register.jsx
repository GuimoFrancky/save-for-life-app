import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Colors from './../constants/Colors';
// Import Firebase
import database, { set } from '@react-native-firebase/database';
// Import the config to ensure Firebase is initialized (the import itself initializes it)
import '../config/firabase';

export default function SignUp() {
  const router = useRouter();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Check if database is available
    try {
      // Just test if we can get a reference
      const testRef = database().ref('.info/connected');
      setIsInitialized(true);
      console.log('Firebase database is ready');
    } catch (error) {
      console.error('Firebase initialization error:', error);
      alert('Problème de connexion à la base de données');
    }
  }, []);

  // State for form fields
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [objective, setObjective] = useState('');
  const [duration, setDuration] = useState('');
  const [cityQuarter, setCityQuarter] = useState('');
  const [activities, setActivities] = useState('');
  const [motivations, setMotivations] = useState('');
  const [contact, setContact] = useState('');
  const [accountType, setAccountType] = useState('Compte Simple');
  const [balance, setBalance] = useState(0);
  const [password, setPassword] = useState('');
  const [accountTypes] = useState([
    { label: 'Compte Simple', value: 'Compte Simple' },
    { label: 'Compte Objectifs', value: 'Compte objectifs' },
    { label: 'Compte Bloqué', value: 'Compte Bloque' },
  ]);

  const [modalVisible, setModalVisible] = useState(false);

  const generateId = () => {
    return Date.now().toString();
  };

  const handleSubmit = () => {
    if (!isInitialized) {
      alert('Base de données non initialisée. Veuillez réessayer.');
      return;
    }

    if (!lastName || !firstName || !objective || !duration || !cityQuarter || !activities || !motivations || !contact) {
      alert('Validation', 'Veuillez remplir tous les champs!');
      return;
    }

    const userId = generateId();
    
    // Use database() WITHOUT passing the URL - it uses the default app
    // The URL is already configured in firebaseConfig
    database()
      .ref('/register/' + userId)
      .set({
        id: userId,
        lastName: lastName,
        firstName: firstName,
        objective: objective,
        duration: duration,
        cityQuarter: cityQuarter,
        activities: activities,
        motivations: motivations,
        contact: contact,
        accountType: accountType,
        balance: 0,
        password: password,
        createdAt: database.ServerValue.TIMESTAMP
      })
      .then(() => {
        alert('Succès', 'Inscription réussie!');
        // Clear form
        setLastName('');
        setFirstName('');
        setObjective('');
        setDuration('');
        setCityQuarter('');
        setActivities('');
        setMotivations('');
        setContact('');
        setBalance(0);
        setPassword('');
        setAccountType('Compte Simple');
        
        // Navigate to sign in after successful registration
        setTimeout(() => {
          router.push('/auth/signIn');
        }, 1500);
      })
      .catch((error) => {
        console.error('Error saving data:', error);
        alert('Une erreur est survenue lors de l\'inscription. Veuillez réessayer.\n' + error.message);
      });
  };

  const selectAccountType = (type) => {
    setAccountType(type.value);
    setModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.headerContainer}>
            <Image 
              source={require('../../assets/images/sava-splash.png')}
              style={{
                width: 400,
                height: 200,
                resizeMode: 'center'
              }}
            />
            <Text style={styles.title}>S'inscrire</Text>
          </View>

          <View style={styles.formContainer}>
            {/* Account Type Dropdown */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Type de Compte</Text>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.dropdownButtonText}>
                  {accountType || "Sélectionnez un type de compte"}
                </Text>
                <Text style={styles.dropdownIcon}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* Modal for account type selection */}
            <Modal
              animationType="slide"
              transparent={true}
              visible={modalVisible}
              onRequestClose={() => setModalVisible(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Sélectionnez le type de compte</Text>
                    <TouchableOpacity
                      onPress={() => setModalVisible(false)}
                      style={styles.closeButton}
                    >
                      <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                  <FlatList
                    data={accountTypes}
                    keyExtractor={(item) => item.value}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.modalItem,
                          accountType === item.value && styles.modalItemSelected
                        ]}
                        onPress={() => selectAccountType(item)}
                      >
                        <Text style={[
                          styles.modalItemText,
                          accountType === item.value && styles.modalItemTextSelected
                        ]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                </View>
              </View>
            </Modal>

            <Text style={styles.label}>Nom</Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez votre nom"
              value={lastName}
              onChangeText={setLastName}
            />

            <Text style={styles.label}>Prénom</Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez votre prénom"
              value={firstName}
              onChangeText={setFirstName}
            />

            <Text style={styles.label}>Objectif</Text>
            <TextInput
              style={styles.input}
              placeholder="Quel est votre objectif ?"
              value={objective}
              onChangeText={setObjective}
            />

            <Text style={styles.label}>Durée</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 6 mois, 1 an"
              value={duration}
              onChangeText={setDuration}
            />

            <Text style={styles.label}>Ville/Quartier</Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez votre ville/quartier"
              value={cityQuarter}
              onChangeText={setCityQuarter}
            />

            <Text style={styles.label}>Quelles Activités Faites-vous ?</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Décrivez vos activités..."
              multiline={true}
              numberOfLines={3}
              value={activities}
              onChangeText={setActivities}
            />

            <Text style={styles.label}>Quelles Sont Vos Motivations ?</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Décrivez vos motivations..."
              multiline={true}
              numberOfLines={3}
              value={motivations}
              onChangeText={setMotivations}
            />

            <Text style={styles.label}>Contact (Téléphone ou Email)</Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez votre téléphone ou email"
              value={contact}
              onChangeText={setContact}
              keyboardType="default"
            />

            <Text style={styles.label}>Mot de passe</Text>
              <TextInput
                style={styles.input}
                placeholder="Entrez votre mot de passe"
                secureTextEntry={true}
                value={password}
                onChangeText={setPassword}
              />

            <TouchableOpacity
              style={[styles.submitButton, !isInitialized && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={!isInitialized}
            >
              <Text style={styles.submitButtonText}>
                {isInitialized ? "S'inscrire" : "Initialisation..."}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      
      <View style={styles.footer}>
        <Text style={styles.footerText}>Vous avez déjà un compte?</Text>
        <Pressable onPress={() => router.push('/auth/signIn')}>
          <Text style={styles.footerLink}>Connectez-vous ici!</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// Add disabled button style
const styles = StyleSheet.create({
  // ... all your existing styles
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'outfit-bold',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 5,
    fontFamily: 'outfit',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#fff',
    marginBottom: 15,
    fontFamily: 'outfit',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  dropdownButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  dropdownButtonText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'outfit',
  },
  dropdownIcon: {
    fontSize: 12,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '80%',
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'outfit-bold',
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  modalItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalItemSelected: {
    backgroundColor: '#e3f2fd',
  },
  modalItemText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'outfit',
  },
  modalItemTextSelected: {
    color: Colors.SECONDARY || '#007AFF',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: Colors.SECONDARY || '#007AFF',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'outfit-bold',
  },
  footer: {
    display: 'flex',
    flexDirection: 'row',
    gap: 5,
    marginTop: 20,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  footerText: {
    fontFamily: 'outfit',
  },
  footerLink: {
    color: Colors.SECONDARY,
    fontFamily: 'outfit-bold',
  },
});