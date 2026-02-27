import { useRouter } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Colors from "./constants/Colors";


export default function Index() {

 const router=useRouter();

  return (
    <View
    style={{
      flex: 1,
      backgroundColor: Colors.WHITE,
      overflow: "scroll",  
    }}
    >
      <Image source={require('.././assets/images/landing.jpg')} 
        style={{
          margin:0,
        width:'100%',
        height: 400,
        resizeMode:"contain"
        
        }}
      />
      
      <View 
      style={{
        backgroundColor: Colors.PRIMARY,
        // borderTopLeftRadius: 35,
        // borderTopRightRadius: 35,
        paddingBottom:25
      }}
      >
      <Text style={{
        fontSize:30,
        textAlign: 'center',
        color: Colors.WHITE,
        fontFamily: 'outfit-bold'
      }}>
          Welcome to SAVE FOR LIFE
        </Text>

        <Text style={{
          fontSize: 20,
          color:Colors.WHITE,
          marginTop:20,
          textAlign:'center',
          fontFamily: 'outfit'
        }}>Tap the Explore tab to learn more about what's included in this starter app.
        </Text>

        <TouchableOpacity style={style.button}
        onPress={()=>router.push('./auth/register')}
        >
          <Text style={[style.buttonText, { color: Colors.SECONDARY }]}>Get Started</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[style.button, { 
          borderWidth: 1,
          borderColor: Colors.WHITE,
          backgroundColor: Colors.PRIMARY}]}>
              <Text style={[style.buttonText, {
            color:Colors.WHITE
          }]}
          onPress={()=>router.push('./auth/signIn')}
          >Already Have An Account</Text>
        </TouchableOpacity>


      </View>  
   
    </View>
  );
}
const style = StyleSheet.create({
  button:{
    padding: 15,
    backgroundColor: Colors.WHITE,
    marginTop:20,
    borderRadius: 10,
    width: '50%',
   margin: 'auto'
  },
  buttonText:{
    textAlign:'center',
    fontSize: 18,
    fontFamily: 'outfit-bold'
  },
  image:{
    margin: 0,
    width:'100%',
    height: 400,
    backgroundSize:'cover',
  }

})
