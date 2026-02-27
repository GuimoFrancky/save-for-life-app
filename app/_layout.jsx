import { Stack } from "expo-router";
// Import polyfill at the VERY TOP
import 'setimmediate';

export default function RootLayout() {
  return <Stack>

     <Stack.Screen
     name="index"
     options={{ headerShown: false }} />

    <Stack.Screen
     name="(tabs)"
     options={{ headerShown: false }} />

      <Stack.Screen
     name="(admin)/index"
     options={{ headerShown: false }} />

      

     <Stack.Screen 
      name="auth/signIn"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="auth/register"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/home"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/formation"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/deposite"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/about"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/profile"
     options={{ headerShown: false }} />

     <Stack.Screen 
      name="Client/withdraw"
     options={{ headerShown: false }} />
  
  </Stack>;
}
