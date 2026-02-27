import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Colors from './../constants/Colors';
// Import Firebase
import database from '@react-native-firebase/database';
// Import the config to ensure Firebase is initialized
import '../config/firabase';

export default function SignIn(navigation) {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    // Validate inputs
    if (!firstName || !password) {
      alert('Erreur', 'Veuillez entrer votre prénom et mot de passe');
      return;
    }

    setLoading(true);

    try {
      // Check in register table
      const usersRef = database().ref('/register');
      const usersSnapshot = await usersRef.once('value');
      const users = usersSnapshot.val();

      let userFound = null;
      let userId = null;
      let isAdmin = false;

      // Search in register table
      if (users) {
        const userIds = Object.keys(users);
        for (const id of userIds) {
          const user = users[id];
          if (user.firstName === firstName || user.lastName === firstName) {
            if (user.password === password) {
              userFound = { ...user, id };
              userId = id;
              // Check if user is admin (Stive)
              if (firstName === 'Stive' && password === 'Stive12345.?') {
                isAdmin = true;
              }
              break;
            }
          }
        }
      }

      // Handle sign in result
      if (userFound) {
        // Store user data in AsyncStorage for later use
        await AsyncStorage.setItem('currentUserId', userId);
        await AsyncStorage.setItem('currentUser', JSON.stringify({
          id: userId,
          firstName: userFound.firstName,
          lastName: userFound.lastName || '',
          email: userFound.email || '',
          balance: userFound.balance || 0,
          phone: userFound.contact || '',
          objective: userFound.objective || '',
          duration: userFound.duration || '',
          cityQuarter: userFound.cityQuarter || '',
          activities: userFound.activities || '',
          accountType: userFound.accountType || 'standard'
        }));

        if (isAdmin) {
           router.push('/(admin)');
        } else {
           router.push('/Client/home');
        }
      } else {
        alert(
          
          'Aucun compte trouvé avec ces identifiants. Veuillez vous inscrire.',
          [
            {
              text: 'S\'inscrire',
              onPress: () => router.push('/auth/register')
            },
            {
              text: 'Réessayer',
              style: 'cancel'
            }
          ]
        );
      }
    } catch (error) {
      console.error('Sign in error:', error);
      alert(
        
        'Une erreur est survenue lors de la connexion. Veuillez réessayer.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{
      display: 'flex',
      alignItems: 'center',
      paddingTop: 100,
      flex: 1,
      padding: 25,
      backgroundColor: Colors.WHITE
    }}>
      <Image 
        source={require('../../assets/images/sava-splash.png')}
        style={{
          width: 400,
          height: 200,
          resizeMode: 'center'
        }}
      />
      <ScrollView 
        className='flex-1 px-5'
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={{
          minHeight: "100%", 
          paddingBottom: 20
        }}
      >
        <Text style={{
          fontSize: 30,
          fontFamily: 'outfit-bold',
          paddingTop: 30
        }}>
          Welcome Back
        </Text>

        <TextInput 
          placeholder='Enter Your First Name' 
          style={styles.textInput}
          value={firstName}
          onChangeText={setFirstName}
          keyboardType="default"
          autoCapitalize="words"
        />
        
        <TextInput 
          placeholder='Enter Password' 
          secureTextEntry={true} 
          style={styles.textInput}
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity 
          style={{
            padding: 15,
            backgroundColor: Colors.SECONDARY,
            width: '100%',
            marginTop: 25,
            borderRadius: 10,
            opacity: loading ? 0.7 : 1
          }}
          onPress={handleSignIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={Colors.WHITE} />
          ) : (
            <Text style={{
              fontFamily: 'outfit-bold',
              fontSize: 20,
              color: Colors.WHITE,
              textAlign: 'center'
            }}>
              Sign In
            </Text>
          )}
        </TouchableOpacity>

        <View style={{
          display: 'flex',
          flexDirection: 'row',
          gap: 5,
          marginTop: 20,
          justifyContent: 'center'
        }}>
          <Text style={{
            fontFamily: 'outfit'
          }}>
            Don't have an account?
          </Text>
          <Pressable
            onPress={() => router.push('/auth/register')}
          >
            <Text style={{
              color: Colors.SECONDARY,
              fontFamily: 'outfit-bold'
            }}>
              Create New Here!
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  textInput: {
    borderWidth: 1,
    width: '100%',
    padding: 15,
    fontSize: 18,
    marginTop: 20,
    borderRadius: 8,
    borderColor: '#ccc'
  }
});